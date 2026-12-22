/** Photo de profil, ou initiale. Décoratif : le nom est toujours écrit à côté. */
export function Avatar({ name, photo }: { name: string; photo: string | undefined }) {
  return photo ? (
    <img className="ak-initial" src={photo} alt="" width={40} height={40} />
  ) : (
    <span className="ak-initial" aria-hidden="true">
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
