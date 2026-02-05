import Container from "@/components/container";

export default function AdminRouteGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <section className="py-8">
      <Container className="max-w-screen-2xl">{children}</Container>
    </section>
  );
}
