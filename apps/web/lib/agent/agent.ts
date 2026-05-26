import { createReactAgent } from '@langchain/langgraph/prebuilt'
import { ChatOpenAI } from '@langchain/openai'
import { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres'
import { MemorySaver } from '@langchain/langgraph'
import { buildTools } from './tools'
import { buildSystemPrompt, type TenantContext } from './prompts'

// PostgresSaver para persistir sessoes de chat entre requests/workers
// Fallback para MemorySaver se connection string nao configurada (dev local)
let checkpointerInstance: PostgresSaver | MemorySaver | null = null

async function getCheckpointer() {
  if (checkpointerInstance) return checkpointerInstance

  const dbUrl = process.env.SUPABASE_DB_URL
  if (dbUrl && process.env.ENABLE_DEV_ROUTES !== 'true') {
    try {
      const saver = PostgresSaver.fromConnString(dbUrl)
      await saver.setup()
      checkpointerInstance = saver
    } catch (error) {
      console.warn('[Agent] Erro ao conectar no PostgresSaver. Usando MemorySaver.', error)
      checkpointerInstance = new MemorySaver()
    }
  } else {
    console.warn('[Agent] Ambiente DEV ou SUPABASE_DB_URL ausente — usando MemorySaver')
    checkpointerInstance = new MemorySaver()
  }

  return checkpointerInstance
}

export async function createStoqlyAgent(ctx: TenantContext) {
  const model = new ChatOpenAI({
    model: 'gpt-4o',
    temperature: 0,
    openAIApiKey: process.env.OPENAI_API_KEY,
  })

  const tools = buildTools(ctx)
  const systemPrompt = buildSystemPrompt(ctx)
  const checkpointer = await getCheckpointer()

  return createReactAgent({
    llm: model,
    tools,
    checkpointSaver: checkpointer,
    messageModifier: systemPrompt,
  })
}

export type StoqlyAgent = Awaited<ReturnType<typeof createStoqlyAgent>>
