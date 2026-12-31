import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";

const FEATURES = [
  ["Gastos e receitas", "Lance entradas e saídas por categoria e veja o saldo do mês na hora.", "sm:col-span-2"],
  ["Parcelas", "Saiba o que já pagou, o que falta e o que vence em seguida.", ""],
  ["Carteira", "Registre compras, vendas e proventos dos seus ativos.", ""],
  ["Alertas no celular", "Escolha um preço alvo e receba uma notificação quando a ação chegar nele.", "sm:col-span-2"],
  ["Preço justo", "Compare Bazin, Graham e Gordon com premissas que você pode editar.", "sm:col-span-2"],
  ["Caixinhas", "Separe dinheiro por objetivo.", ""],
] as const;

const STEPS = [
  ["Crie sua conta", "O cadastro é confirmado pelo seu e-mail."],
  ["Teste por 10 minutos", "O acesso ao painel é completo."],
  ["Assine se gostar", "O pagamento é por PIX, dentro do app."],
];

const primary = "rounded-full bg-accent px-7 py-3.5 font-semibold text-white transition hover:opacity-90";
const secondary = "rounded-full border border-surface-border px-7 py-3.5 font-semibold text-ink transition hover:border-accent";
const card = "rounded-3xl border border-surface-border bg-surface-raised p-6";

function Preview() {
  const bars = [42, 58, 36, 71, 54, 86];
  return (
    <figure className="relative">
      <div aria-hidden className="absolute -inset-6 rounded-[3rem] bg-accent/20 blur-3xl" />
      <div className="relative rotate-1 rounded-[2rem] border border-surface-border bg-surface-raised p-6 shadow-2xl">
        <p className="text-sm text-slate-400">Saldo do mês</p>
        <p className="font-display text-4xl font-bold tabular-nums text-ink">R$ 2.480,00</p>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <p className="rounded-2xl bg-surface p-3 text-slate-400">Entradas<b className="block text-lg text-income">R$ 6.200,00</b></p>
          <p className="rounded-2xl bg-surface p-3 text-slate-400">Saídas<b className="block text-lg text-expense">R$ 3.720,00</b></p>
        </div>
        <div aria-hidden className="mt-5 flex h-28 items-end gap-2">
          {bars.map((h, i) => (
            <span key={i} style={{ height: `${h}%` }} className={`flex-1 rounded-t-lg ${i === 5 ? "bg-accent" : "bg-accent/30"}`} />
          ))}
        </div>
      </div>
      <figcaption className="relative mt-4 text-center text-xs text-slate-500">Exemplo com valores fictícios</figcaption>
    </figure>
  );
}

export function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-hidden bg-surface text-slate-300">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-5 sm:px-6">
        <Link href="/" className="font-display text-lg font-bold text-ink">Atlas Invest</Link>
        <nav className="flex items-center gap-2 text-sm sm:gap-5">
          <a href="#recursos" className="hidden hover:text-ink md:inline">Recursos</a>
          <a href="#planos" className="hidden hover:text-ink md:inline">Planos</a>
          <ThemeToggle />
          <Link href="/login" className="rounded-full border border-surface-border px-4 py-2 font-semibold text-ink">Entrar</Link>
          <Link href="/cadastro" className="hidden rounded-full bg-accent px-4 py-2 font-semibold text-white sm:inline">Criar conta</Link>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6">
        <section className="grid items-center gap-14 py-14 lg:grid-cols-2 lg:py-24">
          <div>
            <h1 className="font-display text-5xl font-bold leading-[1.05] tracking-tight text-ink sm:text-6xl">
              Seu dinheiro <span className="text-accent">no mapa.</span>
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-slate-400">
              Gastos, parcelas e investimentos no mesmo lugar, para você saber quanto entrou, quanto saiu e o que vem pela frente.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/cadastro" className={primary}>Testar grátis</Link>
              <Link href="/login" className={secondary}>Já tenho conta</Link>
            </div>
          </div>
          <Preview />
        </section>

        <section id="recursos" className="py-16">
          <h2 className="font-display text-3xl font-bold text-ink">Tudo o que você acompanha</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {FEATURES.map(([title, text, span]) => (
              <article key={title} className={`${card} ${span}`}>
                <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="grid gap-6 border-y border-surface-border py-14 sm:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <div key={title}>
              <p className="font-display text-4xl font-bold text-accent">{i + 1}</p>
              <h3 className="mt-2 font-semibold text-ink">{title}</h3>
              <p className="mt-1 text-sm text-slate-400">{text}</p>
            </div>
          ))}
        </section>

        <section id="planos" className="py-20 text-center">
          <h2 className="font-display text-3xl font-bold text-ink">Um plano só, sem complicação</h2>
          <div className={`${card} mx-auto mt-8 max-w-sm`}>
            <p className="font-display text-5xl font-bold text-ink">R$ 5,00<span className="text-base text-slate-400"> / mês</span></p>
            <p className="mt-3 text-sm text-slate-400">O valor do PIX pode ter alguns centavos a mais, para identificar o seu pagamento.</p>
            <Link href="/cadastro" className={`${primary} mt-6 block`}>Começar o teste</Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-surface-border py-8 text-center text-xs text-slate-500">
        Atlas Invest · As informações de investimentos não são recomendação de compra ou venda.
      </footer>
    </div>
  );
}
