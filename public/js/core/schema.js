// Esquema declarativo das seções do prontuário (sem navegador, sem Firebase).
import { calcularIdade } from './validacao.js';

const menorDeIdade = (dados) => {
  const idade = calcularIdade(dados?.identificacao?.nascimento, new Date());
  return typeof idade === 'number' && idade < 18;
};

const sn = (id, rotulo, extra = {}) => ({ id, rotulo, tipo: 'simnao', ...extra });
const crit = (id, rotulo, rotuloAlerta, extra = {}) =>
  sn(id, rotulo, { critico: true, rotuloAlerta, ...extra });
const na = (id, rotulo) => ({ id, rotulo, tipo: 'normalAlterado' });

export const SECOES = [
  {
    id: 'identificacao', titulo: 'Identificação do paciente', numero: 1,
    campos: [
      { id: 'nome', rotulo: 'Nome completo', tipo: 'texto', largura: 'longa' },
      { id: 'nascimento', rotulo: 'Data de nascimento', tipo: 'data', largura: 'curta' },
      {
        id: 'sexo', rotulo: 'Sexo', tipo: 'radio', largura: 'curta',
        opcoes: [{ valor: 'F', rotulo: 'Feminino' }, { valor: 'M', rotulo: 'Masculino' }, { valor: 'O', rotulo: 'Outro' }],
      },
      { id: 'cpf', rotulo: 'CPF', tipo: 'texto', largura: 'curta' },
      { id: 'rg', rotulo: 'RG', tipo: 'texto', largura: 'curta' },
      {
        id: 'estadoCivil', rotulo: 'Estado civil', tipo: 'select', largura: 'curta',
        opcoes: [
          { valor: 'solteiro', rotulo: 'Solteiro(a)' }, { valor: 'casado', rotulo: 'Casado(a)' },
          { valor: 'divorciado', rotulo: 'Divorciado(a)' }, { valor: 'viuvo', rotulo: 'Viúvo(a)' },
          { valor: 'uniao', rotulo: 'União estável' },
        ],
      },
      { id: 'profissao', rotulo: 'Profissão', tipo: 'texto', largura: 'curta' },
      { id: 'endereco', rotulo: 'Endereço', tipo: 'texto', largura: 'longa' },
      { id: 'telefone', rotulo: 'Telefone/WhatsApp', tipo: 'texto', largura: 'curta' },
      { id: 'email', rotulo: 'E-mail', tipo: 'texto', largura: 'longa' },
      { id: 'convenio', rotulo: 'Convênio', tipo: 'texto', largura: 'curta' },
      { id: 'comoConheceu', rotulo: 'Como conheceu a clínica', tipo: 'texto', largura: 'curta' },
      { id: 'respNome', rotulo: 'Responsável legal: nome', tipo: 'texto', largura: 'longa', mostrarSe: menorDeIdade },
      { id: 'respCpf', rotulo: 'Responsável legal: CPF', tipo: 'texto', largura: 'curta', mostrarSe: menorDeIdade },
      { id: 'respParentesco', rotulo: 'Responsável legal: parentesco', tipo: 'texto', largura: 'curta', mostrarSe: menorDeIdade },
      { id: 'primeiroAtendimento', rotulo: 'Data do primeiro atendimento', tipo: 'data', largura: 'curta' },
    ],
  },
  {
    id: 'queixa', titulo: 'Queixa principal', numero: 2,
    campos: [
      { id: 'motivo', rotulo: 'Motivo da consulta', tipo: 'textarea', largura: 'longa' },
      { id: 'duracao', rotulo: 'Há quanto tempo', tipo: 'texto', largura: 'curta' },
      { id: 'historico', rotulo: 'Histórico do problema', tipo: 'textarea', largura: 'longa' },
    ],
  },
  {
    id: 'anamneseMedica', titulo: 'Anamnese médica', numero: 3,
    campos: [
      sn('tratamento', 'Está em tratamento médico?'),
      sn('medicamento', 'Usa algum medicamento? Quais?'),
      crit('alergia', 'Tem alergia (medicamentos, anestésicos, látex, alimentos)?', 'ALERGIA'),
      sn('cirurgia', 'Já fez cirurgia?'),
      sn('internado', 'Já foi internado?'),
      crit('cardiaco', 'Problemas cardíacos / usa marcapasso?', 'CARDIOPATIA'),
      crit('hipertensao', 'Hipertensão ou hipotensão?', 'HIPERTENSÃO'),
      crit('diabetes', 'Diabetes?', 'DIABETES'),
      crit('coagulacao', 'Problemas de coagulação ou sangramento prolongado? Usa anticoagulante?', 'COAGULAÇÃO/ANTICOAGULANTE'),
      sn('cicatrizacao', 'Problemas de cicatrização?'),
      sn('infecciosa', 'Hepatite, HIV, tuberculose ou outra doença infecciosa?'),
      sn('asma', 'Asma, bronquite ou problemas respiratórios?'),
      sn('epilepsia', 'Epilepsia, convulsões ou desmaios?'),
      sn('renal', 'Problemas renais?'),
      sn('hepatico', 'Problemas hepáticos?'),
      sn('tireoide', 'Problemas de tireoide?'),
      sn('anemia', 'Anemia?'),
      sn('gastrite', 'Gastrite ou úlcera?'),
      sn('cancer', 'Câncer?'),
      sn('radioquimio', 'Fez radioterapia ou quimioterapia?'),
      crit('bifosfonatos', 'Usa ou usou bifosfonatos (medicamentos para osteoporose)?', 'BIFOSFONATOS'),
      crit('gestante', 'Está grávida ou amamentando?', 'GESTANTE/LACTANTE', {
        mostrarSe: (dados) => dados?.identificacao?.sexo === 'F',
      }),
      sn('fuma', 'Fuma?'),
      sn('alcool', 'Consome bebida alcoólica?'),
      sn('drogas', 'Usa outras drogas?'),
      { id: 'pressao', rotulo: 'Pressão arterial aferida na consulta (ex.: 120/80 mmHg)', tipo: 'texto', largura: 'curta' },
      { id: 'outras', rotulo: 'Outras informações de saúde relevantes', tipo: 'textarea', largura: 'longa' },
    ],
  },
  {
    id: 'anamneseOdonto', titulo: 'Anamnese odontológica', numero: 4,
    campos: [
      { id: 'ultimaConsultaData', rotulo: 'Data da última consulta ao dentista', tipo: 'data', largura: 'curta' },
      { id: 'ultimaConsultaMotivo', rotulo: 'Motivo da última consulta ao dentista', tipo: 'texto', largura: 'longa' },
      sn('reacaoAnestesia', 'Reação a anestesia odontológica?'),
      sn('sangramentoGengiva', 'Sangramento na gengiva?'),
      sn('sensibilidade', 'Sensibilidade (frio, quente, doce)?'),
      sn('atm', 'Dor ou estalos na mandíbula (ATM)?'),
      sn('dorCabeca', 'Dor de cabeça frequente?'),
      sn('bruxismo', 'Bruxismo (range ou aperta os dentes)?'),
      sn('respiraBoca', 'Respira pela boca?'),
      sn('ronca', 'Ronca?'),
      sn('roerUnhas', 'Hábito: roer unhas?'),
      sn('morderObjetos', 'Hábito: morder objetos?'),
      sn('chupeta', 'Hábito: chupeta/dedo (crianças)?'),
      { id: 'escovacao', rotulo: 'Escovação por dia', tipo: 'texto', largura: 'curta' },
      sn('fioDental', 'Fio dental?'),
      sn('enxaguante', 'Enxaguante?'),
      sn('protese', 'Usa prótese ou aparelho ortodôntico?'),
      { id: 'medo', rotulo: 'Medo ou ansiedade com dentista (escala 0 a 10)', tipo: 'escala', largura: 'longa' },
      sn('experienciaRuim', 'Experiência ruim em tratamento anterior?'),
    ],
  },
  {
    id: 'exame', titulo: 'Exame clínico', numero: 5,
    campos: [
      na('face', 'Extraoral: face'),
      na('linfonodos', 'Extraoral: linfonodos'),
      na('atmExame', 'Extraoral: ATM'),
      na('labios', 'Intraoral: lábios'),
      na('lingua', 'Intraoral: língua'),
      na('palato', 'Intraoral: palato'),
      na('assoalho', 'Intraoral: assoalho bucal'),
      na('mucosa', 'Intraoral: mucosa jugal'),
      na('gengiva', 'Intraoral: gengiva'),
      {
        id: 'higiene', rotulo: 'Higiene bucal', tipo: 'radio', largura: 'curta',
        opcoes: [{ valor: 'boa', rotulo: 'Boa' }, { valor: 'regular', rotulo: 'Regular' }, { valor: 'ruim', rotulo: 'Ruim' }],
      },
      { id: 'oclusao', rotulo: 'Oclusão', tipo: 'textarea', largura: 'longa' },
      { id: 'observacoes', rotulo: 'Observações gerais', tipo: 'textarea', largura: 'longa' },
    ],
  },
];
