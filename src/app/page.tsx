import Image from 'next/image';

export default function MenuPage() {
  return (
    <div className="fixed inset-0 bg-black grid place-items-center">
      <Image
        src="/menu.png"
        alt="Restaurant Menu"
        priority
        width={1333}
        height={749}
        className="
          max-w-[100vw]
          max-h-[100vh]
          w-auto
          h-auto
          object-contain
        "
      />
    </div>
  );
}
