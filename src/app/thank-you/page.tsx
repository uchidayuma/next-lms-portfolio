type ThankYouPageProps = {
  searchParams: {
    method?: string;
    orderId?: string;
  };
};

export default function ThankYouPage({ searchParams }: ThankYouPageProps) {
  const method = (searchParams.method ?? '').toLowerCase();
  const orderId = searchParams.orderId;

  return (
    <section className="py-10 space-y-4">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold">ありがとうございます</h1>
        <p className="text-foreground/80">ご購入の手続きが完了しました。</p>
      </header>

      {orderId ? (
        <div className="rounded border border-token bg-[var(--color-surface)] p-4 text-sm text-foreground/70">
          オーダーID: <span className="font-mono text-foreground">{orderId}</span>
        </div>
      ) : null}

      <div className="space-y-2 text-sm text-foreground/70">
        {method === 'card' ? (
          <>
            <p>決済が確認され次第、受講コースへのアクセスが自動的に付与されます。</p>
            <p>登録メールアドレス宛に領収書と詳細をご確認ください。数分以内に届かない場合は、迷惑メールフォルダもご確認ください。</p>
          </>
        ) : (
          <>
            <p>お手続きありがとうございます。銀行振込の結果は事務局にて確認後、アクセス付与を行います。</p>
            <p>お急ぎの場合は振込明細を添えてお問い合わせください。</p>
          </>
        )}
      </div>
    </section>
  );
}
