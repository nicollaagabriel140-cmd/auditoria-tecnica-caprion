const principles = [
  {
    number: '01',
    title: 'Conversa aberta',
    text: 'Explore ideias e temas complexos sem julgamentos automáticos, com respostas diretas e contexto útil.'
  },
  {
    number: '02',
    title: 'Português do Brasil',
    text: 'Uma conversa natural, com vocabulário e contexto pensados para quem vive e trabalha em português.',
  },
  {
    number: '03',
    title: 'Limites claros',
    text: 'Franqueza não significa colaborar com atividades ilegais ou que coloquem pessoas em risco.',
  },
]

export function Principles() {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-10 sm:py-28">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20">
        <div>
          <p className="mb-5 text-xs tracking-[0.28em] text-sun uppercase">
            Como o Caprion pensa
          </p>
          <h2 className="font-display text-5xl leading-[1] text-balance sm:text-6xl">
            Menos barulho, <em className="text-sun">mais clareza.</em>
          </h2>
        </div>

        <ol className="glass divide-y divide-white/10 rounded-[2rem]">
          {principles.map((item) => (
            <li
              key={item.number}
              className="flex gap-6 px-6 py-7 sm:gap-8 sm:px-9 sm:py-9"
            >
              <span className="font-display text-3xl leading-none text-sun/90">
                {item.number}
              </span>
              <div>
                <h3 className="font-display text-3xl leading-none">
                  {item.title}
                </h3>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {item.text}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
