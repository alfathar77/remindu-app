export type StatusBuatKode = {
  pesanError: string | null;
  kode: string | null;
  kedaluwarsaTeks: string | null;
  urlDeepLink: string | null;
  usernameBot: string | null;
};

export const STATUS_BUAT_KODE_AWAL: StatusBuatKode = {
  pesanError: null,
  kode: null,
  kedaluwarsaTeks: null,
  urlDeepLink: null,
  usernameBot: null,
};

export type StatusPutusTautan = {
  pesanError: string | null;
  pesanSukses: string | null;
};

export const STATUS_PUTUS_TAUTAN_AWAL: StatusPutusTautan = {
  pesanError: null,
  pesanSukses: null,
};
