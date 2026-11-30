// pagina temporara pana facem ecranul adevarat
export default function Placeholder({ title, stage }) {
  return (
    <>
      <h1 className="text-h1">{title}</h1>
      <p className="text-secondary">Pagina va fi construită în etapa {stage}.</p>
    </>
  );
}
