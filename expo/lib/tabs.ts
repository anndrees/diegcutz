// The five sections of the app, in the order of the website's mobile bar. Both the routes and the bar read this list.
export const tabs = [
  { name: "index", label: "Inicio" },
  { name: "sorteos", label: "Sorteos" },
  { name: "reservar", label: "Reservar" },
  { name: "club", label: "Club" },
  { name: "perfil", label: "Perfil" },
] as const;

export type TabName = (typeof tabs)[number]["name"];
