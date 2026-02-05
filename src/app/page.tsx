import Link from "next/link";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { CourseList } from "@/components/course/course-list";
import { Button } from "@/components/ui/button";
import HomeDashboard from "@/components/dashboard/home-dashboard";

function GuestLanding() {
  const highlightPoints = [
    "Comprehensive curriculum management for any subject",
    "Built-in progress tracking and analytics",
    "Modern, responsive design for all devices",
  ];

  const personaCards = [
    {
      title: "For Instructors",
      description: "Create and manage courses with ease using our intuitive dashboard.",
    },
    {
      title: "For Students",
      description: "Track your progress and learn at your own pace with a clean interface.",
    },
    {
      title: "For Administrators",
      description: "Manage users, payments, and system settings from a centralized admin panel.",
    },
  ];

  const roadmap = [
    {
      title: "Phase 1: Foundation",
      points: [
        "Core course management features",
        "User authentication and profile system",
        "Basic video playback capabilities",
      ],
    },
    {
      title: "Phase 2: Engagement",
      points: [
        "Interactive quizzes and assignments",
        "Community forums and discussion boards",
        "Progress tracking and certifications",
      ],
    },
    {
      title: "Phase 3: Scale",
      points: [
        "Advanced analytics and reporting",
        "Third-party integrations",
        "Performance optimization for large user bases",
      ],
    },
  ];

  const curriculum = [
    {
      name: "Starter Plan",
      price: "Free",
      items: ["Access to free courses", "Basic community access", "Limited progress tracking"],
    },
    {
      name: "Pro Plan",
      price: "$29/mo",
      items: ["Access to all courses", "Premium community features", "Advanced analytics"],
    },
    {
      name: "Enterprise",
      price: "Custom",
      items: ["White-label solutions", "Dedicated support", "Custom integrations"],
    },
  ];

  const supportFeatures = [
    {
      title: "Analytics Dashboard",
      description: "Visualize user engagement and course completion rates.",
    },
    {
      title: "Content Library",
      description: "Organize videos, documents, and resources efficiently.",
    },
    {
      title: "Secure Payments",
      description: "Integrated Stripe payment processing for seamless transactions.",
    },
  ];

  return (
    <section className="space-y-10 py-12 sm:py-16">
      <div className="relative overflow-hidden rounded-lg border border-token bg-[color-mix(in_oklab,var(--color-surface)_90%,transparent)] p-6 sm:p-10">
        <div
          className="pointer-events-none absolute -inset-10 opacity-30"
          style={{
            background:
              "radial-gradient(40% 50% at 10% 20%, #6d28d9, transparent), radial-gradient(30% 40% at 90% 10%, #a855f7, transparent)",
            filter: "blur(80px)",
          }}
        />
        <div className="relative space-y-6">
          <span className="rounded-full border border-token px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-foreground/60 sm:text-xs">
            Next.js Learning Management System
          </span>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">Build Your Knowledge Base</h1>
          <p className="max-w-2xl text-base text-foreground/80 sm:text-lg">
            A modern, scalable LMS platform built with Next.js, Prisma, and NextAuth.
            Designed to showcase high-performance web development skills and best practices.
          </p>
          <ul className="grid gap-3 text-sm text-foreground/80 sm:grid-cols-3">
            {highlightPoints.map((point) => (
              <li
                key={point}
                className="rounded border border-token bg-[color-mix(in_oklab,var(--color-surface)_95%,transparent)] p-4"
              >
                {point}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-3 pt-4">
            <Button asChild>
              <Link href="/catalog" className="w-full text-center sm:w-auto">
                Get Started
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/catalog" className="w-full text-center sm:w-auto">
                View Courses
              </Link>
            </Button>
          </div>
        </div>
      </div>

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Who is this for?</h2>
        <div className="grid gap-4 text-sm text-foreground/80 sm:grid-cols-2 lg:grid-cols-3">
          {personaCards.map((card) => (
            <div
              key={card.title}
              className="rounded border border-token bg-[color-mix(in_oklab,var(--color-surface)_95%,transparent)] p-4 sm:p-5"
            >
              <h3 className="font-medium">{card.title}</h3>
              <p className="mt-2">{card.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-token bg-[color-mix(in_oklab,var(--color-surface)_93%,transparent)] p-6 sm:p-8">
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold">Development Roadmap</h2>
          <p className="text-sm text-foreground/70">
            A phased approach to building a scalable and feature-rich platform.
          </p>
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          {roadmap.map((phase) => (
            <div
              key={phase.title}
              className="rounded border border-token bg-[color-mix(in_oklab,var(--color-surface)_97%,transparent)] p-5"
            >
              <h3 className="text-lg font-semibold">{phase.title}</h3>
              <ul className="mt-3 space-y-2 text-sm text-foreground/80">
                {phase.points.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="mt-1 inline-block h-2 w-2 flex-none rounded-full bg-primary" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div className="space-y-2">
          <h2 className="text-2xl font-semibold">Curriculum Plans</h2>
          <p className="text-sm text-foreground/70">
            Flexible pricing options to suit different learning needs.
          </p>
        </div>
        <div className="grid gap-4 text-sm text-foreground/80 sm:grid-cols-2 lg:grid-cols-3">
          {curriculum.map((course) => (
            <div
              key={course.name}
              className="rounded border border-token bg-[color-mix(in_oklab,var(--color-surface)_95%,transparent)] p-5"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-lg font-semibold">{course.name}</h3>
                <span className="text-xs uppercase tracking-[0.2em] text-foreground/60">{course.price}</span>
              </div>
              <ul className="mt-3 space-y-2">
                {course.items.map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="mt-1 inline-block h-2 w-2 flex-none rounded-full bg-primary" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4 rounded-lg border border-token bg-[color-mix(in_oklab,var(--color-surface)_93%,transparent)] p-6">
        <h2 className="text-xl font-semibold">Platform Features</h2>
        <div className="grid gap-4 text-sm text-foreground/80 sm:grid-cols-2 lg:grid-cols-3">
          {supportFeatures.map((feature) => (
            <div
              key={feature.title}
              className="rounded border border-token bg-[color-mix(in_oklab,var(--color-surface)_97%,transparent)] p-4 sm:p-5"
            >
              <h3 className="font-medium">{feature.title}</h3>
              <p className="mt-2">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-6">
        <div>
          <h2 className="text-2xl font-semibold">Popular Courses</h2>
          <p className="text-sm text-foreground/70">Check out the latest courses and start learning.</p>
        </div>
        <CourseList emptyMessage="No courses published yet." />
      </section>

      <section className="space-y-4 rounded-lg border border-token bg-[color-mix(in_oklab,var(--color-surface)_90%,transparent)] p-6">
        <h2 className="text-xl font-semibold">Tech Highlights</h2>
        <div className="grid gap-4 text-sm text-foreground/80 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded border border-token bg-[color-mix(in_oklab,var(--color-surface)_95%,transparent)] p-4 sm:p-5">
            <h3 className="font-medium">Video Management</h3>
            <p className="mt-2">High-quality video streaming and progress tracking with Local/Bunny and Next.js.</p>
          </div>
          <div className="rounded border border-token bg-[color-mix(in_oklab,var(--color-surface)_95%,transparent)] p-4 sm:p-5">
            <h3 className="font-medium">Authentication & Security</h3>
            <p className="mt-2">Secure user authentication with NextAuth.js.</p>
          </div>
          <div className="rounded border border-token bg-[color-mix(in_oklab,var(--color-surface)_95%,transparent)] p-4 sm:p-5">
            <h3 className="font-medium">Modern Stack</h3>
            <p className="mt-2">Built with Next.js App Router, Tailwind CSS, Prisma, and SQLite for development.</p>
          </div>
        </div>
      </section>
    </section>
  );
}

export default async function Home() {
  const session = await auth();

  if (!session?.user?.id) {
    return <GuestLanding />;
  }

  const enrollmentsData = await db.enrollment.findMany({
    where: { userId: session.user.id },
    select: {
      createdAt: true,
      course: {
        select: {
          id: true,
          slug: true,
          title: true,
          description: true,
        }
      }
    },
    orderBy: { createdAt: 'desc' },
    take: 6
  });

  /* eslint-disable @typescript-eslint/no-explicit-any */
  const enrollments = enrollmentsData.map((item: any) => item.course).filter(Boolean);
  const nextCourseIdentifier = enrollments[0]?.slug || enrollments[0]?.id || null;
  let nextCourseDetail = null;

  if (nextCourseIdentifier) {
    try {
      nextCourseDetail = await db.course.findFirst({
        where: {
          OR: [{ id: nextCourseIdentifier }, { slug: nextCourseIdentifier }]
        },
        include: {
          videos: true,
          chapters: {
            include: {
              lessons: {
                include: {
                  objectives: true
                },
                orderBy: { orderIndex: 'asc' }
              }
            },
            orderBy: { orderIndex: 'asc' }
          }
        }
      });
    } catch (error) {
      console.warn('Failed to load course detail for dashboard', error);
      nextCourseDetail = null;
    }
  }

  const dashboardPayload = nextCourseDetail
    ? {
      id: nextCourseDetail.id,
      slug: nextCourseDetail.slug,
      title: nextCourseDetail.title,
      videos: (nextCourseDetail.videos ?? []).map(v => ({
        ...v,
        fileUrl: v.url // Map url to fileUrl
      })),
      lessons:
        nextCourseDetail.chapters?.flatMap((chapter) =>
          (chapter.lessons ?? []).map((lesson: any) => ({
            id: lesson.id,
            title: lesson.title,
            chapterTitle: chapter.title,
            isFree: lesson.isFree ?? false,
            videoId: lesson.videoId ?? null,
            objectives: lesson.objectives ?? [],
          })),
        ) ?? [],
      objectiveStats: { total: 0, completed: 0 },
    }
    : null;

  return (
    <HomeDashboard
      userEmail={session.user.email || '受講者'}
      enrollments={enrollments.map((course: any) => ({
        id: course.id,
        slug: course.slug,
        title: course.title,
        description: course.description,
      }))}
      nextCourse={dashboardPayload}
    />
  );
}
