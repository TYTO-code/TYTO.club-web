# Varredura de segredos no CI (site)

O workflow `.github/workflows/segredos.yml` roda o **gitleaks** em todo PR e em todo push na `main`,
sobre o **histórico inteiro** (`fetch-depth: 0`): um segredo apagado num commit posterior continua
nos commits antigos e, com o repositório público, vale como vazado. Se achar algo, o job falha e o PR
fica barrado. A saída usa `--redact`: o valor nunca aparece no log.

- **Sem secrets e sem Actions de terceiros.** O gitleaks é compilado com `go install` na versão fixada
  em `GITLEAKS_VERSION` (o Go confere o hash do módulo); `actions/checkout` está fixada por SHA.
- **Config:** `.gitleaks.toml` parte das regras padrão (`useDefault`) e só acrescenta exceções estreitas.
- **Exceções hoje** (varredura de 29/12/2026: só falsos positivos): os valores falsos do teste do hook `bloquear-segredos` e da bateria de ataques às regras do Firestore.
- **Achados antigos já avaliados** ficam em `.gitleaksignore` (por commit:arquivo:regra:linha, com o motivo de cada um). A varredura completa de 01/01/2027 achou 8 no histórico do site (texto de doc, tokens de demonstração, a chave web pública do Firebase num `.env` antigo e uma URL pré-assinada já expirada): nenhum utilizável.

## Se o job falhar

1. Veja o arquivo/linha no log (o valor vem mascarado).
2. **É segredo de verdade?** Revogue/gire a chave **agora** (Firebase, Railway, ClickUp, Resend…); apagar o
   commit não basta, o valor já foi exposto. Só depois remova do código e use variável de ambiente.
3. **É valor falso (teste, exemplo)?** Prefira trocar por algo que não pareça chave. Se não der, acrescente
   uma exceção **por regra e por arquivo** em `.gitleaks.toml` (nunca um arquivo inteiro sem `targetRules`)
   e explique no PR. Nunca cole o segredo real no `.gitleaks.toml`.

## Rodar localmente

```bash
go install github.com/zricethezav/gitleaks/v8@v8.30.1
gitleaks git --config .gitleaks.toml --redact --no-banner .   # histórico
gitleaks dir --config .gitleaks.toml --redact --no-banner .   # arquivos atuais
```

## O que o dono do GitHub ainda ativa (não dá para fazer por código)

**Secret Scanning** e **Push Protection** do GitHub (Settings → Advanced Security / Code security).
O gitleaks no CI roda *depois* do push; a Push Protection barra *antes* de o segredo entrar no repositório.
Os dois se complementam. Ativação é do Dayvid.

Complementa o hook local `.claude/hooks/bloquear-segredos.py` (barra o commit na máquina).
