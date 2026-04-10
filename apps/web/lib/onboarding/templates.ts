export type BusinessType =
  | 'distributor'
  | 'restaurant'
  | 'pharmacy'
  | 'clothing'
  | 'petshop'
  | 'grocery'
  | 'other'

export interface BusinessTemplate {
  label: string
  icon: string
  categories: string[]
  units: string[]
  agentContext: string
  sampleProducts: Array<{ name: string; category: string; unit: string; sell_price: number }>
}

export const BUSINESS_TEMPLATES: Record<BusinessType, BusinessTemplate> = {
  distributor: {
    label: 'Distribuidora / Atacado',
    icon: '🏭',
    categories: ['Cerveja', 'Destilado', 'Água', 'Refrigerante', 'Energético', 'Vinho', 'Suco'],
    units: ['un', 'cx', 'fardo', 'grade', 'lt', 'kg'],
    agentContext: 'distribuidora de bebidas que vende em volume para bares, restaurantes e varejo',
    sampleProducts: [
      { name: 'Skol Lata 350ml', category: 'Cerveja', unit: 'un', sell_price: 4.5 },
      { name: 'Brahma 600ml', category: 'Cerveja', unit: 'un', sell_price: 7.0 },
      { name: 'Água Mineral 500ml', category: 'Água', unit: 'un', sell_price: 2.5 },
    ],
  },
  restaurant: {
    label: 'Restaurante / Bar / Lanchonete',
    icon: '🍽️',
    categories: ['Carnes', 'Hortifruti', 'Laticínios', 'Bebidas', 'Descartáveis', 'Temperos', 'Grãos'],
    units: ['kg', 'lt', 'un', 'cx', 'porção', 'dz', 'g'],
    agentContext: 'restaurante que controla insumos para produção e vendas de pratos',
    sampleProducts: [
      { name: 'Frango (kg)', category: 'Carnes', unit: 'kg', sell_price: 18.0 },
      { name: 'Arroz 5kg', category: 'Grãos', unit: 'cx', sell_price: 22.0 },
      { name: 'Óleo de Soja 900ml', category: 'Temperos', unit: 'un', sell_price: 8.5 },
    ],
  },
  pharmacy: {
    label: 'Farmácia / Drogaria',
    icon: '💊',
    categories: ['Medicamentos', 'Higiene', 'Cosméticos', 'Suplementos', 'Descartáveis', 'Bebê'],
    units: ['un', 'cx', 'fr', 'tb', 'amp'],
    agentContext: 'farmácia com controle de estoque de medicamentos e produtos de saúde',
    sampleProducts: [
      { name: 'Dipirona 500mg cx 20cp', category: 'Medicamentos', unit: 'cx', sell_price: 8.9 },
      { name: 'Shampoo Anticaspa 400ml', category: 'Higiene', unit: 'un', sell_price: 19.9 },
      { name: 'Vitamina C 1g 30cp', category: 'Suplementos', unit: 'cx', sell_price: 25.0 },
    ],
  },
  clothing: {
    label: 'Loja de Roupas / Calçados',
    icon: '👗',
    categories: ['Camisetas', 'Calças', 'Vestidos', 'Calçados', 'Acessórios', 'Íntimos', 'Infantil'],
    units: ['un', 'par', 'kit'],
    agentContext: 'loja de vestuário com controle de estoque por tamanho e modelo',
    sampleProducts: [
      { name: 'Camiseta Básica M', category: 'Camisetas', unit: 'un', sell_price: 49.9 },
      { name: 'Calça Jeans Slim 42', category: 'Calças', unit: 'un', sell_price: 129.9 },
      { name: 'Tênis Casual 38', category: 'Calçados', unit: 'par', sell_price: 189.9 },
    ],
  },
  petshop: {
    label: 'Pet Shop',
    icon: '🐾',
    categories: ['Ração', 'Medicamentos', 'Acessórios', 'Higiene', 'Brinquedos', 'Aquário'],
    units: ['un', 'kg', 'cx', 'fr', 'sc'],
    agentContext: 'pet shop com controle de estoque de produtos para animais',
    sampleProducts: [
      { name: 'Ração Golden Adulto 15kg', category: 'Ração', unit: 'sc', sell_price: 149.9 },
      { name: 'Antipulgas Frontline', category: 'Medicamentos', unit: 'un', sell_price: 89.9 },
      { name: 'Coleira Anti-Pulgas M', category: 'Acessórios', unit: 'un', sell_price: 35.0 },
    ],
  },
  grocery: {
    label: 'Mercadinho / Mercearia',
    icon: '🛒',
    categories: ['Alimentos', 'Bebidas', 'Limpeza', 'Higiene', 'Frios', 'Hortifruti', 'Padaria'],
    units: ['un', 'kg', 'lt', 'cx', 'dz', 'g'],
    agentContext: 'mercadinho de bairro com amplo mix de produtos de consumo diário',
    sampleProducts: [
      { name: 'Feijão Carioca 1kg', category: 'Alimentos', unit: 'un', sell_price: 7.9 },
      { name: 'Coca-Cola 2L', category: 'Bebidas', unit: 'un', sell_price: 9.5 },
      { name: 'Detergente Ypê 500ml', category: 'Limpeza', unit: 'un', sell_price: 3.5 },
    ],
  },
  other: {
    label: 'Outro tipo de negócio',
    icon: '📦',
    categories: ['Categoria A', 'Categoria B', 'Categoria C'],
    units: ['un', 'cx', 'kg', 'lt'],
    agentContext: 'negócio com controle de estoque e vendas',
    sampleProducts: [],
  },
}

export function getTemplate(type: BusinessType): BusinessTemplate {
  return BUSINESS_TEMPLATES[type] ?? BUSINESS_TEMPLATES.other
}
