import Container from "@/components/container";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center py-12">
      <Container className="max-w-lg w-full space-y-8">
        {children}
      </Container>
    </div>
  );
}
