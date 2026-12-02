const principles = [
  {
    number: '01',
    title: 'Pergunte sem cerimônia',
    text: 'Assuntos complexos merecem espaço para contexto, nuances e diferentes pontos de vista.',
  },
  {
    number: '02',
    title: 'Receba contrapontos úteis',
    text: 'Peça para testar uma ideia, comparar caminhos ou entender o que ainda falta saber.',
  },
  {
    number: '03',
    title: 'Mantenha o controle',
    text: 'Suas conversas ficam no histórico da sua conta, e você pode excluir qualquer conversa quando quiser.',
  },
]

export function Principles() {
  return (
    <section id="o-que-faz" className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-10 sm:py-24">
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div>
          <p className="mb-5 text-xs tracking-[0.28em] text-sun uppercase">O que importa</p>
          <h2 className="font-display text-5xl leading-[1] text-balance sm:text-6xl">
            Ideias abertas. <em className="text-sun">Mais perspectiva.</em>
          </h2>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
            Caprion é um assistente de uso geral: conversa, explica, ajuda a escrever e organiza caminhos possíveis — sem fingir que existe uma resposta única para tudo.
          </p>
        </div>
        <ol className="glass divide-y divide-white/10 rounded-[2rem]">
          {principles.map((item) => (
            <li key={item.number} className="flex gap-6 px-6 py-6 sm:gap-8 sm:px-9 sm:py-8">
              <span className="font-display text-3xl leading-none text-sun/90">{item.number}</span>
              <div>
                <h3 className="font-display text-3xl leading-none">{item.title}</h3>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">{item.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
