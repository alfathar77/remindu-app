import Image from "next/image";

import logoBakrie from "../../public/Bakrie University.png";

/**
 * Logo Universitas Bakrie untuk header/brand RemindU.
 *
 * Memakai berkas `public/Bakrie University.png` (nama dengan spasi dan huruf
 * kapital) lewat static import Next.js, sehingga URL dan dimensi gambar
 * di-encode otomatis. Ditempatkan di atas bidang putih agar logo tetap jelas
 * di atas header merah Bakrie.
 */
export function LogoBakrie() {
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-kartu bg-white px-1.5 py-1 shadow-kartu">
      <Image
        src={logoBakrie}
        alt="Universitas Bakrie"
        loading="eager"
        sizes="64px"
        className="h-9 w-auto sm:h-10"
      />
    </span>
  );
}
