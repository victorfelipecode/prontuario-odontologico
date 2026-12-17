// Dados da clínica e configuração do Firebase.
export const CLINICA = {
  nome: 'Clínica Exemplo',
  endereco: '',
  telefone: '',
  responsavel: '',
  cro: '',
  cidade: '',
  logoUrl: '',
  corDestaque: '#167373',
};

// Objeto do projeto Firebase (preenchido na Task 13). Enquanto null, o site
// só usa o modo arquivo — exceto em localhost, que usa os emuladores (abaixo).
export const FIREBASE_CONFIG = null;

// Projeto de demonstração para os emuladores locais (valores fictícios).
export const FIREBASE_CONFIG_DEMO = {
  apiKey: 'demo-key',
  authDomain: 'demo-clinica-exemplo.firebaseapp.com',
  projectId: 'demo-clinica-exemplo',
};

// { config, emulador } ou null (null = só modo arquivo).
export function configEfetiva() {
  if (FIREBASE_CONFIG) return { config: FIREBASE_CONFIG, emulador: false };
  if (['localhost', '127.0.0.1'].includes(location.hostname)) return { config: FIREBASE_CONFIG_DEMO, emulador: true };
  return null;
}
