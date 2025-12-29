// api.js - Simulação de backend para demonstração

// Esta é uma versão simulada do backend para demonstração
// Em produção, substitua por uma API real

class MockAPI {
    constructor() {
        this.chatHistories = new Map();
        this.initMockData();
    }

    initMockData() {
        // Histórico de chat simulado
        this.chatHistories.set('session-demo', [
            {
                role: "system",
                content: "Você é um assistente extremamente inteligente, criativo e prestativo. Usa emojis para deixar a conversa mais viva. Seu nome é Kant, é humanizado e fala com sotaque paulista. Você é curto e direto ao ponto, sem enrolação, e não fala muito sobre você."
            }
        ]);
    }

    async handleChat(message, sessionId) {
        // Simula delay de rede
        await new Promise(resolve => setTimeout(resolve, 800));
        
        // Gera uma resposta simulada baseada na mensagem
        const response = this.generateResponse(message);
        
        // Atualiza histórico
        const history = this.chatHistories.get(sessionId) || [];
        history.push({ role: "user", content: message });
        history.push({ role: "assistant", content: response });
        this.chatHistories.set(sessionId, history);
        
        return { reply: response };
    }

    generateResponse(message) {
        const lowerMessage = message.toLowerCase();
        
        const responses = {
            'script': `Aqui está um script sugerido para você! 📝\n\n**Cancelamento de Pedido**\n\n1️⃣ Confirme o número do pedido\n2️⃣ Verifique o status atual\n3️⃣ Informe os prazos e condições\n4️⃣ Forneça o número do protocolo\n\nLembre-se de sempre manter um tom empático! ❤️`,
            
            'cancelamento': `Para **cancelamento de pedido**, siga este fluxo:\n\n🔸 Solicite o número do pedido\n🔸 Confirme o motivo do cancelamento\n🔸 Verifique se há pedidos combinados\n🔸 Informe sobre possíveis devoluções\n🔸 Forneça o protocolo de cancelamento\n\n📞 Lembre-se: Sempre ofereça alternativas!`,
            
            'protocolo': `**Modelo de Protocolo:**\n\n📋 Protocolo: #NAT-2024-XXXXX\n📅 Data de abertura: ${new Date().toLocaleDateString()}\n⏱️ Prazo para resolução: 5 dias úteis\n📧 Retorno por: E-mail cadastrado\n\n💡 Dica: Sempre confirme os dados de contato!`,
            
            'cliente': `Para lidar com **cliente insatisfeito**:\n\n1️⃣ **Ouça ativamente** - Deixe o cliente desabafar\n2️⃣ **Valide sentimentos** - "Entendo sua frustração..."\n3️⃣ **Ofereça solução** - Apresente opções concretas\n4️⃣ **Comprometa-se** - Defina prazos claros\n5️⃣ **Acompanhe** - Retorne mesmo sem novidades\n\n✨ Empatia é a chave!`,
            
            'default': `Olá! Eu sou o Kant, seu assistente de IA para atendimento Diamante! 💎\n\nPosso ajudá-lo com:\n• Sugestões de scripts\n• Ajustes de texto\n• Modelos de protocolo\n• Respostas para situações específicas\n\nComo posso ser útil hoje? 😊`
        };
        
        for (const [key, response] of Object.entries(responses)) {
            if (lowerMessage.includes(key)) {
                return response;
            }
        }
        
        // Resposta generativa simulada
        return `Entendi sua solicitação sobre "${message}"! 🤔\n\nBaseado no contexto de atendimento, recomendo:\n\n✅ Usar linguagem clara e objetiva\n✅ Confirmar dados importantes\n✅ Manter tom empático\n✅ Fornecer prazos realistas\n✅ Oferecer canais de acompanhamento\n\nPrecisa de um modelo mais específico? Posso elaborar um script completo para você! ✨`;
    }
}

// Exporta para uso
window.mockAPI = new MockAPI();

// Simulação de chamada API
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { MockAPI };
}