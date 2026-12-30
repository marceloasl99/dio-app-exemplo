import { formatDate, formatMoney } from "../lib/finance/formatting";
import type { Currency, FinanceDataset } from "../lib/finance/types";

type ThemeName = "light" | "ocean" | "dark";

interface ProfileSectionProps {
  dataset: FinanceDataset;
  sessionCount: number;
  theme: ThemeName;
  onThemeChange: (theme: ThemeName) => void;
  onOpenStatement: () => void;
  onOpenHelp: () => void;
}

const CURRENCIES: Currency[] = ["BRL", "USD", "EUR"];

const SIMULATED_PROFILE = {
  fullName: "Marina Costa Oliveira",
  displayName: "Cliente DIO",
  cpfMasked: "***.482.910-**",
  branch: "0001",
  accountNumber: "482910-7",
  email: "cliente.dio@matrixbank.exemplo",
  phone: "+55 (11) 90000-0000",
  segment: "MatriX Digital · Perfil Educacional",
  city: "São Paulo — SP (endereço fictício)",
  memberSince: "2025-01-01"
};

const OPEN_FINANCE_CONSENTS = [
  {
    id: "consent-local",
    provider: "Base Local Sintética (MatriX Demo)",
    status: "Ativo · Somente leitura",
    scope: "Contas, saldos e extrato local (01/01/2025 a 31/12/2026)",
    control: "Armazenado localmente no navegador; zero conexão bancária real."
  },
  {
    id: "consent-plaid",
    provider: "Plaid Sandbox (ins_109508 · First Platypus Bank)",
    status: "Sob demanda · Somente leitura",
    scope: "POST /accounts/get e POST /transactions/get via Edge Function",
    control: "Token vinculado ao auth.uid() em RLS fechado; sem escrita."
  },
  {
    id: "consent-rag",
    provider: "Assistente Institucional (Simulação RAG)",
    status: "Simulado · Privacidade reforçada",
    scope: "Apenas totais agregados por moeda e top categorias (sem PII)",
    control: "Nenhum extrato bruto, CPF ou credencial é enviado ao LLM."
  }
];

const THEME_OPTIONS: Array<{ id: ThemeName; label: string }> = [
  { id: "light", label: "Claro" },
  { id: "ocean", label: "Oceano" },
  { id: "dark", label: "Noturno" }
];

export default function ProfileSection({
  dataset,
  sessionCount,
  theme,
  onThemeChange,
  onOpenStatement,
  onOpenHelp
}: ProfileSectionProps) {
  const assetTotals = CURRENCIES.map((currency) => {
    const accounts = dataset.accounts.filter((account) => account.classification === "asset" && account.currency === currency);
    if (!accounts.length) return null;
    const availableComplete = accounts.every((account) => account.availableBalanceCents !== null);
    return {
      currency,
      count: accounts.length,
      availableCents: availableComplete
        ? accounts.reduce((sum, account) => sum + (account.availableBalanceCents ?? 0), 0)
        : null
    };
  }).filter((item): item is NonNullable<typeof item> => item !== null);

  const liabilityAccounts = dataset.accounts.filter((account) => account.classification === "liability");

  return (
    <section className="profile-section" id="perfil" aria-label="Perfil e dados pessoais fictícios">
      <div className="section-heading-row">
        <div>
          <p className="eyebrow">PERFIL &amp; DADOS PESSOAIS</p>
          <h2>{SIMULATED_PROFILE.fullName}</h2>
          <p>Cadastro 100% fictício criado apenas para demonstrar uma experiência bancária completa no desafio DIO.</p>
        </div>
        <span className="profile-sim-badge">Perfil simulado · Nenhum dado real</span>
      </div>

      <div className="profile-grid">
        <article className="profile-info-card">
          <div className="profile-hero">
            <div className="profile-hero-avatar" aria-hidden="true">M</div>
            <div>
              <strong>{SIMULATED_PROFILE.fullName}</strong>
              <small>{SIMULATED_PROFILE.segment}</small>
              <small>Cliente desde {formatDate(SIMULATED_PROFILE.memberSince)} · Ref.: {formatDate(dataset.metadata.periodEnd)}</small>
            </div>
          </div>

          <dl className="profile-dl">
            <div>
              <dt>Nome de exibição</dt>
              <dd>{SIMULATED_PROFILE.displayName}</dd>
            </div>
            <div>
              <dt>CPF (fictício)</dt>
              <dd>{SIMULATED_PROFILE.cpfMasked}</dd>
            </div>
            <div>
              <dt>Agência / Conta</dt>
              <dd>{SIMULATED_PROFILE.branch} · {SIMULATED_PROFILE.accountNumber}</dd>
            </div>
            <div>
              <dt>E-mail ilustrativo</dt>
              <dd>{SIMULATED_PROFILE.email}</dd>
            </div>
            <div>
              <dt>Telefone ilustrativo</dt>
              <dd>{SIMULATED_PROFILE.phone}</dd>
            </div>
            <div>
              <dt>Localidade</dt>
              <dd>{SIMULATED_PROFILE.city}</dd>
            </div>
          </dl>
        </article>

        <article className="profile-info-card">
          <h3>Resumo de contas vinculadas</h3>
          <p className="profile-card-sub">Moedas exibidas separadamente, sem conversão. Dívidas e limites não entram como dinheiro disponível.</p>
          <div className="profile-balances">
            {assetTotals.map((item) => (
              <div className="profile-balance-row" key={item.currency}>
                <span>Disponível ({item.currency}) · {item.count} conta(s)</span>
                <strong>{item.availableCents === null ? "Não informado" : formatMoney(item.availableCents, item.currency)}</strong>
              </div>
            ))}
            {liabilityAccounts.map((account) => (
              <div className="profile-balance-row liability" key={account.id}>
                <span>Dívida · {account.name} ({account.currency})</span>
                <strong>{formatMoney(account.balanceCents, account.currency)}</strong>
              </div>
            ))}
          </div>

          <div className="profile-preferences">
            <h4>Preferências locais do navegador</h4>
            <div className="profile-pref-row">
              <span>Tema visual</span>
              <div className="profile-theme-pills" role="group" aria-label="Escolher tema no perfil">
                {THEME_OPTIONS.map((option) => (
                  <button
                    aria-pressed={theme === option.id}
                    className={theme === option.id ? "profile-theme-pill active" : "profile-theme-pill"}
                    key={option.id}
                    onClick={() => onThemeChange(option.id)}
                    type="button"
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="profile-pref-row">
              <span>Conversas salvas localmente</span>
              <strong>{sessionCount}</strong>
            </div>
            <div className="profile-quick-actions">
              <button className="button button-quiet" onClick={onOpenStatement} type="button">Abrir extrato</button>
              <button className="button button-quiet" onClick={onOpenHelp} type="button">Central de ajuda</button>
            </div>
          </div>
        </article>

        <article className="profile-info-card profile-card-wide">
          <h3>Consentimentos Open Finance (ilustrativo · somente leitura)</h3>
          <p className="profile-card-sub">No Open Finance, você controla consentimento, escopo e revogação. Nenhuma operação de escrita (Pix, transferência ou crédito) é habilitada.</p>
          <div className="consent-grid">
            {OPEN_FINANCE_CONSENTS.map((consent) => (
              <div className="consent-card" key={consent.id}>
                <div className="consent-top">
                  <strong>{consent.provider}</strong>
                  <span className="consent-badge">{consent.status}</span>
                </div>
                <p><b>Escopo:</b> {consent.scope}</p>
                <p><b>Controle:</b> {consent.control}</p>
              </div>
            ))}
          </div>
        </article>
      </div>
    </section>
  );
}
