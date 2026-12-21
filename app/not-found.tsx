import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto mt-24 max-w-md px-4">
      <h1 className="text-xl font-semibold">Not found</h1>
      <p className="mt-2 text-gray-700">This page does not exist, or you do not have access to it.</p>
      <Link href="/projects" className="mt-4 inline-block underline">Go to projects</Link>
    </main>
  );
}
