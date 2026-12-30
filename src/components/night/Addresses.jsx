import { CONTACTS } from "@/lib/contact";

/** Who to write to, one row per kind of mail. */
export function Addresses() {
  return (
    <dl className="ad">
      {CONTACTS.map(([who, email]) => (
        <div key={email}>
          <dt>{who}</dt>
          <dd>
            <a href={`mailto:${email}`}>{email}</a>
          </dd>
        </div>
      ))}
    </dl>
  );
}
