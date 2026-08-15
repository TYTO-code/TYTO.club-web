export type FakeDataFieldId =
  | 'firstName'
  | 'lastName'
  | 'email'
  | 'username'
  | 'password'
  | 'phone'
  | 'cpf'
  | 'cnpj'
  | 'address'
  | 'city'
  | 'state'
  | 'zip'
  | 'company'
  | 'jobTitle'
  | 'uuid';

export interface FakeDataFieldDefinition {
  id: FakeDataFieldId;
  label: string;
}

export const FAKE_DATA_FIELDS: FakeDataFieldDefinition[] = [
  { id: 'firstName', label: 'Nome' },
  { id: 'lastName', label: 'Sobrenome' },
  { id: 'email', label: 'Email' },
  { id: 'username', label: 'Usuário' },
  { id: 'password', label: 'Senha' },
  { id: 'phone', label: 'Telefone' },
  { id: 'cpf', label: 'CPF (fictício)' },
  { id: 'cnpj', label: 'CNPJ (fictício)' },
  { id: 'address', label: 'Endereço' },
  { id: 'city', label: 'Cidade' },
  { id: 'state', label: 'Estado' },
  { id: 'zip', label: 'CEP' },
  { id: 'company', label: 'Empresa' },
  { id: 'jobTitle', label: 'Cargo' },
  { id: 'uuid', label: 'UUID' },
];

const FIRST_NAMES = [
  'Ana', 'Bruno', 'Carla', 'Daniel', 'Eduarda', 'Felipe', 'Gabriela', 'Henrique',
  'Isabela', 'João', 'Karina', 'Lucas', 'Mariana', 'Nicolas', 'Otávio', 'Patrícia',
  'Rafael', 'Sofia', 'Thiago', 'Vitória', 'Wesley', 'Yasmin', 'André', 'Beatriz',
  'Caio', 'Débora', 'Enzo', 'Fernanda', 'Gustavo', 'Helena', 'Igor', 'Julia',
];

const LAST_NAMES = [
  'Silva', 'Santos', 'Oliveira', 'Souza', 'Rodrigues', 'Ferreira', 'Alves', 'Pereira',
  'Lima', 'Gomes', 'Costa', 'Ribeiro', 'Martins', 'Carvalho', 'Almeida', 'Lopes',
  'Soares', 'Fernandes', 'Vieira', 'Barbosa', 'Rocha', 'Dias', 'Nascimento', 'Moreira',
];

const CITY_STATE_PAIRS: [string, string][] = [
  ['São Paulo', 'SP'], ['Campinas', 'SP'], ['Rio de Janeiro', 'RJ'], ['Niterói', 'RJ'],
  ['Belo Horizonte', 'MG'], ['Uberlândia', 'MG'], ['Curitiba', 'PR'], ['Londrina', 'PR'],
  ['Porto Alegre', 'RS'], ['Caxias do Sul', 'RS'], ['Salvador', 'BA'], ['Feira de Santana', 'BA'],
  ['Recife', 'PE'], ['Fortaleza', 'CE'], ['Brasília', 'DF'], ['Goiânia', 'GO'],
  ['Florianópolis', 'SC'], ['Joinville', 'SC'], ['Vitória', 'ES'], ['Manaus', 'AM'],
];

const STREET_PREFIXES = ['Rua', 'Avenida', 'Alameda', 'Travessa'];
const STREET_NAMES = [
  'das Flores', 'Brasil', 'das Palmeiras', 'Sete de Setembro', 'Rio Branco', 'Getúlio Vargas',
  'dos Ipês', 'Paulista', 'Central', 'das Acácias', 'XV de Novembro', 'Barão do Rio Branco',
];

const COMPANY_PREFIXES = [
  'Nexus', 'Vértice', 'Prisma', 'Horizonte', 'Quantum', 'Órbita', 'Matriz', 'Alfa',
  'Cinza', 'Delta', 'Zênite', 'Boreal',
];
const COMPANY_SUFFIXES = ['Tecnologia', 'Soluções', 'Comércio', 'Consultoria', 'Sistemas', 'Indústria', 'Serviços'];

const JOB_TITLES = [
  'Desenvolvedor(a) Backend', 'Desenvolvedor(a) Frontend', 'Engenheiro(a) de Software',
  'Analista de Dados', 'Gerente de Produto', 'Designer UX/UI', 'Analista de Suporte',
  'Arquiteto(a) de Soluções', 'Especialista em Segurança', 'Cientista de Dados',
  'Gerente de Projetos', 'Analista Financeiro',
];

const EMAIL_DOMAINS = ['exemplo.com', 'teste.dev', 'mail.test', 'fakemail.com', 'sample.io'];

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomItem<T>(items: T[]): T {
  return items[randomInt(0, items.length - 1)];
}

function pad(value: number, length: number): string {
  return String(value).padStart(length, '0');
}

function stripAccents(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function randomUuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }

  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

function calculateCpfDigit(digits: number[], weightStart: number): number {
  const sum = digits.reduce((total, digit, index) => total + digit * (weightStart - index), 0);
  const remainder = sum % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}

export function generateCpf(): string {
  const base = Array.from({ length: 9 }, () => randomInt(0, 9));
  const dv1 = calculateCpfDigit(base, 10);
  const dv2 = calculateCpfDigit([...base, dv1], 11);
  const digits = [...base, dv1, dv2];

  return `${digits.slice(0, 3).join('')}.${digits.slice(3, 6).join('')}.${digits.slice(6, 9).join('')}-${digits.slice(9).join('')}`;
}

const CNPJ_WEIGHTS_1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
const CNPJ_WEIGHTS_2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

function calculateCnpjDigit(digits: number[], weights: number[]): number {
  const sum = digits.reduce((total, digit, index) => total + digit * weights[index], 0);
  const remainder = sum % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}

export function generateCnpj(): string {
  const base = [...Array.from({ length: 8 }, () => randomInt(0, 9)), 0, 0, 0, 1];
  const dv1 = calculateCnpjDigit(base, CNPJ_WEIGHTS_1);
  const dv2 = calculateCnpjDigit([...base, dv1], CNPJ_WEIGHTS_2);
  const digits = [...base, dv1, dv2];

  return `${digits.slice(0, 2).join('')}.${digits.slice(2, 5).join('')}.${digits.slice(5, 8).join('')}/${digits.slice(8, 12).join('')}-${digits.slice(12).join('')}`;
}

export function generateCep(): string {
  return `${pad(randomInt(1000, 99999), 5)}-${pad(randomInt(0, 999), 3)}`;
}

export function generatePhone(): string {
  return `(${pad(randomInt(11, 99), 2)}) 9${pad(randomInt(0, 9999), 4)}-${pad(randomInt(0, 9999), 4)}`;
}

function generatePassword(): string {
  const charset = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*';
  return Array.from({ length: 14 }, () => charset[randomInt(0, charset.length - 1)]).join('');
}

export type FakeDataRecord = Partial<Record<FakeDataFieldId, string>>;

export function generateFakeRecord(fields: FakeDataFieldId[]): FakeDataRecord {
  const firstName = randomItem(FIRST_NAMES);
  const lastName = randomItem(LAST_NAMES);
  const [city, state] = randomItem(CITY_STATE_PAIRS);
  const wanted = new Set(fields);
  const record: FakeDataRecord = {};

  if (wanted.has('firstName')) record.firstName = firstName;
  if (wanted.has('lastName')) record.lastName = lastName;

  if (wanted.has('email')) {
    const handle = stripAccents(`${firstName}.${lastName}${randomInt(1, 999)}`).toLowerCase();
    record.email = `${handle}@${randomItem(EMAIL_DOMAINS)}`;
  }

  if (wanted.has('username')) {
    record.username = stripAccents(`${firstName}${lastName}${randomInt(1, 9999)}`).toLowerCase();
  }

  if (wanted.has('password')) record.password = generatePassword();
  if (wanted.has('phone')) record.phone = generatePhone();
  if (wanted.has('cpf')) record.cpf = generateCpf();
  if (wanted.has('cnpj')) record.cnpj = generateCnpj();

  if (wanted.has('address')) {
    record.address = `${randomItem(STREET_PREFIXES)} ${randomItem(STREET_NAMES)}, ${randomInt(1, 2500)}`;
  }

  if (wanted.has('city')) record.city = city;
  if (wanted.has('state')) record.state = state;
  if (wanted.has('zip')) record.zip = generateCep();

  if (wanted.has('company')) {
    record.company = `${randomItem(COMPANY_PREFIXES)} ${randomItem(COMPANY_SUFFIXES)}`;
  }

  if (wanted.has('jobTitle')) record.jobTitle = randomItem(JOB_TITLES);
  if (wanted.has('uuid')) record.uuid = randomUuid();

  return record;
}

export function generateFakeDataset(count: number, fields: FakeDataFieldId[]): FakeDataRecord[] {
  return Array.from({ length: count }, () => generateFakeRecord(fields));
}

export function fakeDatasetToCsv(dataset: FakeDataRecord[], fields: FakeDataFieldId[]): string {
  const fieldLabels = fields.map((id) => FAKE_DATA_FIELDS.find((field) => field.id === id)?.label ?? id);

  const escapeCsvValue = (value: string) => {
    if (/[",\n]/.test(value)) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  };

  const rows = dataset.map((record) => fields.map((id) => escapeCsvValue(record[id] ?? '')).join(','));

  return [fieldLabels.join(','), ...rows].join('\n');
}
