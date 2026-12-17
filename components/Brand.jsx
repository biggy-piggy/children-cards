import Link from 'next/link';

export default function Brand({ prefetch }) {
  return (
    <Link href="/" className="brand" prefetch={prefetch}>
      <img src="/icon.png" alt="" width={34} height={34} />
      карточки чудес
    </Link>
  );
}
