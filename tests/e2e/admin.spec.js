const { test, expect } = require('@playwright/test');
const fs = require('fs/promises');
const path = require('path');

test.describe.configure({ mode: 'serial' });

const dataDir = path.resolve(__dirname, '../../data');
const coursesPath = path.join(dataDir, 'courses.json');
const paymentsPath = path.join(dataDir, 'payments.json');

let originalCourses = null;
let originalPayments = null;

async function readFileSafe(filePath) {
  try {
    return await fs.readFile(filePath, 'utf8');
  } catch (error) {
    if (error?.code === 'ENOENT') {
      return null;
    }
    throw error;
  }
}

async function restoreFile(filePath, contents) {
  if (contents === null) {
    await fs.rm(filePath, { force: true });
    return;
  }
  await fs.writeFile(filePath, contents, 'utf8');
}

async function seedCourses(courses) {
  await fs.mkdir(dataDir, { recursive: true });
  const now = new Date().toISOString();
  await fs.writeFile(
    coursesPath,
    JSON.stringify(
      {
        courses: courses.map((course) => ({
          id: course.id,
          slug: course.slug,
          title: course.title,
          description: course.description ?? '',
          createdAt: course.createdAt ?? now,
          updatedAt: course.updatedAt ?? now,
          videos: course.videos ?? [],
        })),
      },
      null,
      2,
    ),
    'utf8',
  );
}

async function seedPayments(seed) {
  await fs.mkdir(dataDir, { recursive: true });
  const defaults = {
    plans: [],
    consultations: [],
    planInstallments: [],
    planCourses: [],
    planConsultations: [],
    orders: [],
    orderItems: [],
    consultationEntitlements: [],
  };
  await fs.writeFile(
    paymentsPath,
    JSON.stringify(
      {
        ...defaults,
        ...seed,
      },
      null,
      2,
    ),
    'utf8',
  );
}

test.beforeAll(async () => {
  originalCourses = await readFileSafe(coursesPath);
  originalPayments = await readFileSafe(paymentsPath);
});

test.afterAll(async () => {
  await restoreFile(coursesPath, originalCourses);
  await restoreFile(paymentsPath, originalPayments);
});

test('admin dashboard surfaces the connection warning', async ({ page }) => {
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: '管理ダッシュボード' })).toBeVisible();
  await expect(page.getByText('データベース接続に失敗しました', { exact: false })).toBeVisible();
});

test('course creation failures are shown to the administrator', async ({ page }) => {
  await seedCourses([
    {
      id: 'crs_alpha',
      slug: 'alpha-course',
      title: 'Alpha Course',
      description: '最初のコース',
    },
  ]);
  await seedPayments({});

  await page.route('**/api/courses', async (route) => {
    if (route.request().method() === 'POST') {
      await route.fulfill({
        status: 500,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ error: 'テスト用のエラーです。' }),
      });
      return;
    }
    await route.continue();
  });

  await page.goto('/admin/courses');
  await page.getByLabel('タイトル').fill('Playwright テストコース');
  await page.getByLabel('スラッグ').fill(`playwright-${Date.now()}`);
  await page.getByLabel('説明').fill('テストで作成したコースです。');
  await page.getByRole('button', { name: 'コースを作成' }).click();
  await expect(page.getByText('テスト用のエラーです。')).toBeVisible();
});

test('course reload failures show inline error messages', async ({ page }) => {
  await seedCourses([
    {
      id: 'crs_beta',
      slug: 'beta-course',
      title: 'Beta Course',
      description: '2番目のコース',
    },
  ]);
  await seedPayments({});

  await page.goto('/admin/courses');

  await page.route('**/api/courses', async (route) => {
    if (route.request().method() === 'GET') {
      await route.fulfill({
        status: 500,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ error: 'failed to refresh' }),
      });
      return;
    }
    await route.continue();
  });

  await page.getByRole('button', { name: '再読み込み' }).click();
  await expect(page.getByText('コース一覧の取得に失敗しました')).toBeVisible();
});

test('admin course list shows seeded data and updates stats with search', async ({ page }) => {
  await seedCourses([
    {
      id: 'crs_alpha_stats',
      slug: 'alpha-foundations',
      title: 'Alpha Foundations',
      description: '基礎力を鍛えるコース',
      videos: [{ id: 'vid-1' }, { id: 'vid-2' }],
    },
    {
      id: 'crs_beta_stats',
      slug: 'growth-beta',
      title: 'Growth Beta',
      description: 'ビジネス成長戦略',
      videos: [{ id: 'vid-3' }],
    },
    {
      id: 'crs_gamma_stats',
      slug: 'creative-gamma',
      title: 'Creative Gamma',
      description: 'クリエイティブ発想法',
      videos: [],
    },
  ]);
  await seedPayments({});

  await page.goto('/admin/courses');

  await expect(page.getByText('ローカルに保存されているコース情報', { exact: false })).toBeVisible();
  const tableRows = page.locator('table tbody tr');
  await expect(tableRows).toHaveCount(3);

  const totalCoursesStat = page.getByTestId('stat-total-courses').locator('.text-2xl');
  const filteredCoursesStat = page.getByTestId('stat-filtered-courses').locator('.text-2xl');
  const totalVideosStat = page.getByTestId('stat-total-videos').locator('.text-2xl');

  await expect(totalCoursesStat).toHaveText('3');
  await expect(filteredCoursesStat).toHaveText('3');
  await expect(totalVideosStat).toHaveText('3');

  const searchInput = page.getByPlaceholder('コース名・スラッグで検索');
  await searchInput.fill('beta');
  await expect(tableRows).toHaveCount(1);
  await expect(tableRows.first()).toContainText('Growth Beta');
  await expect(filteredCoursesStat).toHaveText('1');

  await searchInput.fill('zzzz');
  await expect(page.getByText('該当するコースが見つかりませんでした。')).toBeVisible();
  await expect(filteredCoursesStat).toHaveText('0');
});

test('admin course row exposes primary action links', async ({ page }) => {
  await seedCourses([
    {
      id: 'crs_actions',
      slug: 'actions-course',
      title: 'Actions Course',
      description: 'リンク検証用コース',
    },
  ]);
  await seedPayments({});

  await page.goto('/admin/courses');

  const firstRow = page.locator('table tbody tr').first();
  const publicLink = firstRow.getByRole('link', { name: '公開ページ' });
  const learningLink = firstRow.getByRole('link', { name: '学習ページ' });
  const adminLink = firstRow.getByRole('link', { name: 'コンテンツ管理' });

  await expect(publicLink).toHaveAttribute('href', '/catalog/actions-course');
  await expect(learningLink).toHaveAttribute('href', '/dashboard/courses/actions-course');
  await expect(adminLink).toHaveAttribute('href', '/admin/courses/crs_actions');
});

test('plan list allows editing seeded plans from local data', async ({ page }) => {
  const now = new Date().toISOString();
  await seedCourses([
    {
      id: 'crs_plan_target',
      slug: 'plan-target',
      title: 'Plan Target Course',
      description: 'プランに含まれるコース',
    },
  ]);
  await seedPayments({
    plans: [
      {
        id: 'plan_e2e',
        name: 'E2Eテストプラン',
        description: 'Playwright の検証用プラン',
        priceJpy: 12800,
        status: 'draft',
        defaultInstallments: 1,
        featured: false,
        createdAt: now,
        updatedAt: now,
      },
    ],
    planInstallments: [
      {
        id: 'inst_e2e',
        planId: 'plan_e2e',
        installments: 1,
        surchargeJpy: 0,
        stripePriceId: 'price_e2e',
        notes: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
    planCourses: [{ planId: 'plan_e2e', courseId: 'crs_plan_target' }],
  });

  await page.goto('/admin/plans');
  await expect(page.getByText('E2Eテストプラン')).toBeVisible();
  await page.getByRole('button', { name: '編集' }).click();
  await expect(page.locator('#plan-name')).toHaveValue('E2Eテストプラン');
  await expect(page.locator('#plan-price')).toHaveValue('12800');
});

test('orders page surfaces resend errors to the operator', async ({ page }) => {
  const now = new Date().toISOString();
  await seedCourses([
    {
      id: 'crs_orders',
      slug: 'orders-course',
      title: 'Orders Course',
      description: '注文で利用されるコース',
    },
  ]);
  await seedPayments({
    plans: [
      {
        id: 'plan_orders',
        name: '注文用プラン',
        description: '注文テストプラン',
        priceJpy: 9800,
        status: 'published',
        defaultInstallments: 1,
        featured: false,
        createdAt: now,
        updatedAt: now,
      },
    ],
    planInstallments: [
      {
        id: 'inst_orders',
        planId: 'plan_orders',
        installments: 1,
        surchargeJpy: 0,
        stripePriceId: 'price_orders',
        notes: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
    planCourses: [{ planId: 'plan_orders', courseId: 'crs_orders' }],
    orders: [
      {
        id: 'ord_e2e',
        planId: 'plan_orders',
        userId: 'user_e2e',
        status: 'pending',
        amountJpy: 9800,
        installments: 1,
        paymentMethod: 'card',
        providerStatus: 'pending',
        customerEmail: 'user@example.com',
        customerName: 'Playwright User',
        createdAt: now,
        updatedAt: now,
      },
    ],
  });

  await page.route('**/api/orders/ord_e2e/resend-email', async (route) => {
    await route.fulfill({
      status: 500,
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ error: 'mock resend failure' }),
    });
  });

  await page.goto('/admin/orders');
  await page.getByRole('button', { name: 'メール再送' }).click();
  await expect(page.getByText('mock resend failure')).toBeVisible();
});
