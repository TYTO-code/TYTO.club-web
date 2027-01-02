/** Textos do prêmio mensal de cargo, em pt, en e es. `{valor}` e `{mes}` são trocados na tela. */
import type { Locale } from '../hooks/useTranslation';
import type { CurrentState, LastState, Office } from '../utils/officePrize';

export interface OfficePrizeContent {
  title: string;
  perMonth: string;
  offices: Record<Office, string>;
  current: Record<CurrentState, string>;
  actHint: Record<'council' | 'tribuno', string>;
  last: Record<LastState, string>;
  simulation: string;
  limit: string;
  historyTitle: string;
  historyEmpty: string;
  historyError: string;
  simulatedTag: string;
  formerMember: string;
  loading: string;
  loadError: string;
  retry: string;
}

export const OFFICE_PRIZE_CONTENT: Record<Locale, OfficePrizeContent> = {
  pt: {
    title: 'Prêmio de cargo',
    perMonth: 'por mês',
    offices: { rex: 'Rex', council: 'Conselheiro', tribuno: 'Tribuno' },
    current: {
      next_month: 'Você assumiu o cargo depois do começo do mês. O prêmio conta a partir do mês que vem.',
      needs_act: 'Falta uma ação do cargo neste mês.',
      done: 'Você já agiu neste mês. Mantendo o cargo até o fim do mês, o prêmio está garantido, dentro do limite do Pote.',
    },
    actHint: {
      council: 'Vale votar, decidir um pedido ou conferir um marco.',
      tribuno: 'Vale criar uma missão local, pedir orçamento ou investir num projeto.',
    },
    last: {
      paid: 'Em {mes} você recebeu {valor}.',
      reduced: 'Em {mes} você recebeu {valor}. O Pote não cobria todos os prêmios, e cada um recebeu a mesma proporção.',
      no_funds: 'Em {mes} o Pote não tinha Dracmas livres para os prêmios.',
      would_pay: 'Na simulação de {mes}, você receberia {valor}. Nenhum Dracma foi movido.',
      no_act: 'Em {mes} não houve prêmio, porque faltou uma ação do cargo.',
      left_office: 'Em {mes} não houve prêmio, porque o cargo não durou o mês inteiro.',
    },
    simulation: 'Este mês é só simulação. O primeiro mês pago é {mes}.',
    limit: 'O Pote Régio do reino paga no começo do mês seguinte. O total dos prêmios nunca passa da metade da taxa mensal recebida.',
    historyTitle: 'Prêmios de cargo pagos pelo Pote',
    historyEmpty: 'Nenhum mês fechado ainda.',
    historyError: 'Não foi possível carregar os prêmios.',
    simulatedTag: 'simulação',
    formerMember: 'Ex-membro',
    loading: 'Carregando prêmio de cargo…',
    loadError: 'Não foi possível carregar o prêmio de cargo.',
    retry: 'Tentar de novo',
  },
  en: {
    title: 'Office award',
    perMonth: 'per month',
    offices: { rex: 'Rex', council: 'Councilor', tribuno: 'Tribune' },
    current: {
      next_month: 'You took office after the month began. The award counts from next month.',
      needs_act: 'You still need one official action this month.',
      done: 'You have already acted this month. Keep the office until the month ends and the award is yours, within the Pot limit.',
    },
    actHint: {
      council: 'Voting, deciding a request or checking a milestone counts.',
      tribuno: 'Creating a local mission, requesting a budget or investing in a project counts.',
    },
    last: {
      paid: 'In {mes} you received {valor}.',
      reduced: 'In {mes} you received {valor}. The Pot could not cover every award, so everyone got the same share.',
      no_funds: 'In {mes} the Pot had no free Dracmas for awards.',
      would_pay: 'In the {mes} simulation you would receive {valor}. No Dracmas moved.',
      no_act: 'There was no award for {mes}, because one official action was missing.',
      left_office: 'There was no award for {mes}, because the office did not last the whole month.',
    },
    simulation: 'This month is a simulation only. The first paid month is {mes}.',
    limit: 'The realm’s Royal Pot pays at the start of the next month. Awards never add up to more than half of the monthly fees received.',
    historyTitle: 'Office awards paid by the Pot',
    historyEmpty: 'No month closed yet.',
    historyError: 'Could not load the awards.',
    simulatedTag: 'simulation',
    formerMember: 'Former member',
    loading: 'Loading office award…',
    loadError: 'Could not load the office award.',
    retry: 'Try again',
  },
  es: {
    title: 'Premio de cargo',
    perMonth: 'al mes',
    offices: { rex: 'Rex', council: 'Consejero', tribuno: 'Tribuno' },
    current: {
      next_month: 'Asumiste el cargo después del inicio del mes. El premio cuenta a partir del mes que viene.',
      needs_act: 'Falta una acción del cargo este mes.',
      done: 'Ya actuaste este mes. Si mantienes el cargo hasta fin de mes, el premio está garantizado, dentro del límite del Pote.',
    },
    actHint: {
      council: 'Cuenta votar, decidir una solicitud o revisar un hito.',
      tribuno: 'Cuenta crear una misión local, pedir presupuesto o invertir en un proyecto.',
    },
    last: {
      paid: 'En {mes} recibiste {valor}.',
      reduced: 'En {mes} recibiste {valor}. El Pote no cubría todos los premios, y cada uno recibió la misma proporción.',
      no_funds: 'En {mes} el Pote no tenía Dracmas libres para los premios.',
      would_pay: 'En la simulación de {mes}, recibirías {valor}. No se movió ningún Dracma.',
      no_act: 'En {mes} no hubo premio, porque faltó una acción del cargo.',
      left_office: 'En {mes} no hubo premio, porque el cargo no duró el mes completo.',
    },
    simulation: 'Este mes es solo una simulación. El primer mes pagado es {mes}.',
    limit: 'El Pote Regio del reino paga al inicio del mes siguiente. El total de los premios nunca supera la mitad de la tasa mensual recibida.',
    historyTitle: 'Premios de cargo pagados por el Pote',
    historyEmpty: 'Aún no hay ningún mes cerrado.',
    historyError: 'No se pudieron cargar los premios.',
    simulatedTag: 'simulación',
    formerMember: 'Exmiembro',
    loading: 'Cargando premio de cargo…',
    loadError: 'No se pudo cargar el premio de cargo.',
    retry: 'Intentar de nuevo',
  },
};
