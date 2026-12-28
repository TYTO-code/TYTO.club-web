/**
 * Textos das conquistas e do painel, em pt, en e es. A regra de cada uma mora na TYTO.club-API;
 * aqui só o nome e o que a pessoa fez para ganhar. `achievementsList.test.ts` falha se um id ou
 * idioma ficar sem texto.
 */
import type { Locale } from '../hooks/useTranslation';
import type { AchievementCategory } from '../constants/achievementsList';

export interface AchievementText {
  title: string;
  description: string;
}

export interface AchievementsContent {
  heading: string;
  empty: string;
  locked: string;
  categories: Record<AchievementCategory, string>;
  items: Record<string, AchievementText>;
}

const pt: AchievementsContent = {
  heading: 'Conquistas',
  empty: 'Nenhuma conquista ainda. Elas vêm do trabalho entregue.',
  locked: 'Ainda não conquistada',
  categories: { delivery: 'Entrega', project: 'Projeto', governance: 'Governo', community: 'Comunidade' },
  items: {
    on_time_delivery: { title: 'Cumpridor de prazo', description: 'Fechou 10 tasks do ClickUp dentro do prazo.' },
    steady_weeks: { title: 'Constância', description: 'Entregou ao menos uma task por semana, 8 semanas seguidas.' },
    team_delivers: { title: 'Equipe que entrega', description: 'Sua equipe concluiu 10 missões de um projeto que você lidera.' },
    first_revenue: { title: 'Primeira receita', description: 'Fechou um cliente pagante em um projeto que você lidera.' },
    closed_client: { title: 'Cliente fechado', description: 'Fechou um cliente em um projeto que você lidera.' },
    first_sale: { title: 'Primeira venda aprovada', description: 'Teve uma venda de projeto aprovada.' },
    standing_project: { title: 'Projeto de pé', description: 'Lidera um projeto ativo há 6 meses, com 3 membros e entregas reais.' },
    borderless: { title: 'Sem Fronteiras', description: 'Lidera um projeto ativo com membros de 2 países ou mais.' },
    mandate_served: { title: 'Mandato cumprido', description: 'Cumpriu um mandato de Tribuno até o fim.' },
    local_investment: { title: 'Investimento local', description: 'Aplicou o Investimento Local num projeto da sua Pólis, como Tribuno.' },
    realm_founder: { title: 'Fundador de reino', description: 'Fundou um país novo como Colônia.' },
    community_reviewer: { title: 'Revisor', description: 'Confirmou 10 missões da comunidade.' },
    kingdom_donor: { title: 'Doador do Reino', description: 'Doou 500 Dracmas ao Pote Régio.' },
    word_kept: { title: 'Palavra cumprida', description: 'Concluiu um duelo pela confirmação do resultado, sem contestação.' },
    duelist: { title: 'Duelista', description: 'Venceu 5 duelos confirmados.' },
    mentor: { title: 'Mentor', description: 'Recebeu o bônus de mentoria de Dux.' },
    customer_voice: { title: 'Voz do cliente', description: 'Assumiu um atendimento humano de cliente do agente de vendas.' },
    trail_complete: { title: 'Trilha completa', description: 'Concluiu as doze etapas de uma trilha do herói.' },
  },
};

const en: AchievementsContent = {
  heading: 'Achievements',
  empty: 'No achievements yet. They come from work delivered.',
  locked: 'Not earned yet',
  categories: { delivery: 'Delivery', project: 'Project', governance: 'Government', community: 'Community' },
  items: {
    on_time_delivery: { title: 'On-time delivery', description: 'Closed 10 ClickUp tasks by their due date.' },
    steady_weeks: { title: 'Consistency', description: 'Delivered at least one task a week, 8 weeks in a row.' },
    team_delivers: { title: 'A team that delivers', description: 'Your team completed 10 missions of a project you lead.' },
    first_revenue: { title: 'First revenue', description: 'Closed a paying client in a project you lead.' },
    closed_client: { title: 'Client closed', description: 'Closed a client in a project you lead.' },
    first_sale: { title: 'First approved sale', description: 'Had a project sale approved.' },
    standing_project: { title: 'Standing project', description: 'Lead an active project for 6 months, with 3 members and real deliveries.' },
    borderless: { title: 'Borderless', description: 'Lead an active project with members from 2 or more countries.' },
    mandate_served: { title: 'Mandate served', description: 'Served a full term as Tribuno.' },
    local_investment: { title: 'Local investment', description: 'Applied the Local Investment to a project in your Polis, as Tribuno.' },
    realm_founder: { title: 'Realm founder', description: 'Founded a new country as a Colony.' },
    community_reviewer: { title: 'Reviewer', description: 'Confirmed 10 community missions.' },
    kingdom_donor: { title: 'Kingdom donor', description: 'Donated 500 Dracmas to the Royal Pot.' },
    word_kept: { title: 'Word kept', description: 'Finished a duel by confirming the result, with no dispute.' },
    duelist: { title: 'Duelist', description: 'Won 5 confirmed duels.' },
    mentor: { title: 'Mentor', description: 'Received the Dux mentoring bonus.' },
    customer_voice: { title: 'Voice of the customer', description: 'Took over a human support conversation from the sales agent.' },
    trail_complete: { title: 'Trail complete', description: 'Finished all twelve stages of a hero trail.' },
  },
};

const es: AchievementsContent = {
  heading: 'Logros',
  empty: 'Todavía no hay logros. Vienen del trabajo entregado.',
  locked: 'Aún no conseguido',
  categories: { delivery: 'Entrega', project: 'Proyecto', governance: 'Gobierno', community: 'Comunidad' },
  items: {
    on_time_delivery: { title: 'Cumplidor de plazos', description: 'Cerró 10 tareas de ClickUp dentro del plazo.' },
    steady_weeks: { title: 'Constancia', description: 'Entregó al menos una tarea por semana, 8 semanas seguidas.' },
    team_delivers: { title: 'Equipo que entrega', description: 'Tu equipo completó 10 misiones de un proyecto que lideras.' },
    first_revenue: { title: 'Primer ingreso', description: 'Cerró un cliente de pago en un proyecto que lideras.' },
    closed_client: { title: 'Cliente cerrado', description: 'Cerró un cliente en un proyecto que lideras.' },
    first_sale: { title: 'Primera venta aprobada', description: 'Tuvo una venta de proyecto aprobada.' },
    standing_project: { title: 'Proyecto en pie', description: 'Lidera un proyecto activo desde hace 6 meses, con 3 miembros y entregas reales.' },
    borderless: { title: 'Sin Fronteras', description: 'Lidera un proyecto activo con miembros de 2 países o más.' },
    mandate_served: { title: 'Mandato cumplido', description: 'Cumplió un mandato de Tribuno hasta el final.' },
    local_investment: { title: 'Inversión local', description: 'Aplicó la Inversión Local en un proyecto de su Pólis, como Tribuno.' },
    realm_founder: { title: 'Fundador de reino', description: 'Fundó un país nuevo como Colonia.' },
    community_reviewer: { title: 'Revisor', description: 'Confirmó 10 misiones de la comunidad.' },
    kingdom_donor: { title: 'Donante del Reino', description: 'Donó 500 Dracmas al Bote Régio.' },
    word_kept: { title: 'Palabra cumplida', description: 'Terminó un duelo confirmando el resultado, sin disputa.' },
    duelist: { title: 'Duelista', description: 'Ganó 5 duelos confirmados.' },
    mentor: { title: 'Mentor', description: 'Recibió el bono de mentoría de Dux.' },
    customer_voice: { title: 'Voz del cliente', description: 'Asumió una atención humana de un cliente del agente de ventas.' },
    trail_complete: { title: 'Sendero completo', description: 'Completó las doce etapas de un sendero del héroe.' },
  },
};

export const ACHIEVEMENTS_CONTENT: Record<Locale, AchievementsContent> = { pt, en, es };
