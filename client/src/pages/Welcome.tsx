import { useGreeting } from "@/hooks/use-greeting";

export default function Welcome() {
  const { data, isLoading, error } = useGreeting();

  if (isLoading) {
    return <p>Loading...</p>;
  }

  if (error) {
    return (
      <div>
        <h2>Error</h2>
        <p>Could not load the welcome message.</p>
      </div>
    );
  }

  return (
    <main>
      <h1>Welcome</h1>
      <p>{data?.message || "Welcome to the application."}</p>
    </main>
  );
}
