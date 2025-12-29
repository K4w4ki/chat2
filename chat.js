// chat.js - Chatbot funcional com API

class ChatBot {
    constructor() {
        this.messages = [];
        this.sessionId = this.getSessionId();
        this.isTyping = false;
        this.API_URL = "https://chat-diamante.vercel.app/api/chat";
        this.fallbackMode = false;
        
        this.init();
    }

    getSessionId() {
        let sessionId = localStorage.getItem('chatSessionId');
        if (!sessionId) {
            sessionId = 'session-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('chatSessionId', sessionId);
        }
        return sessionId;
    }

    init() {
        this.bindEvents();
        this.loadHistory();
    }

    bindEvents() {
        const sendBtn = document.getElementById('sendMessageBtn');
        const chatInput = document.getElementById('chatInput');
        const clearBtn = document.getElementById('clearChatBtn');
        
        sendBtn.addEventListener('click', () => this.sendMessage());
        
        chatInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
        
        chatInput.addEventListener('input', () => {
            this.autoResizeTextarea(chatInput);
        });
        
        clearBtn.addEventListener('click', () => {
            this.clearChat();
        });
        
        // Perguntas rápidas
        document.querySelectorAll('.quick-question').forEach(btn => {
            btn.addEventListener('click', () => {
                const question = btn.dataset.question;
                this.addMessage(question, 'user');
                this.sendToAI(question);
            });
        });
        
        // Sugestões
        document.querySelectorAll('.suggestion-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                chatInput.value = btn.dataset.text;
                chatInput.focus();
                this.autoResizeTextarea(chatInput);
            });
        });
    }

    autoResizeTextarea(textarea) {
        textarea.style.height = 'auto';
        textarea.style.height = Math.min(textarea.scrollHeight, 150) + 'px';
    }

    async sendMessage() {
        const input = document.getElementById('chatInput');
        const message = input.value.trim();
        
        if (!message) return;
        
        this.addMessage(message, 'user');
        input.value = '';
        this.autoResizeTextarea(input);
        
        await this.sendToAI(message);
    }

    async sendToAI(message) {
        try {
            this.showTypingIndicator();
            
            // Tenta a API real primeiro
            if (!this.fallbackMode) {
                try {
                    const response = await fetch(this.API_URL, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                        },
                        body: JSON.stringify({
                            message,
                            sessionId: this.sessionId
                        })
                    });
                    
                    if (response.ok) {
                        const data = await response.json();
                        this.hideTypingIndicator();
                        
                        if (data.reply) {
                            this.addMessage(data.reply, 'bot');
                            this.saveHistory();
                            return;
                        }
                    }
                } catch (apiError) {
                    console.warn('API falhou, usando modo fallback:', apiError);
                    this.fallbackMode = true;
                }
            }
            
            // Modo fallback
            this.hideTypingIndicator();
            const fallbackReply = this.generateFallbackResponse(message);
            this.addMessage(fallbackReply, 'bot');
            this.saveHistory();
            
        } catch (error) {
            this.hideTypingIndicator();
            console.error('Erro no chat:', error);
            
            const errorMessage = "Desculpe, estou com dificuldades técnicas. Enquanto isso, você pode usar nossos scripts de atendimento!";
            this.addMessage(errorMessage, 'bot');
        }
    }

    generateFallbackResponse(message) {
        const lowerMessage = message.toLowerCase();
        
        // Respostas inteligentes baseadas no contexto
        const responses = {
            'cancelamento': `Para **cancelamento de pedido**, recomendo usar o script específico! 📝\n\nAqui está um resumo do fluxo:\n\n1️⃣ Solicite o número do pedido\n2️⃣ Confirme o motivo do cancelamento\n3️⃣ Verifique se há pedidos combinados\n4️⃣ Informe sobre prazos e condições\n5️⃣ Forneça o protocolo de cancelamento\n\n💡 Dica: Use o script completo para ter todas as informações precisas!`,
            
            'protocolo': `**Sobre protocolos:** 📋\n\n• Protocolos são registros únicos para cada atendimento\n• Devem ser fornecidos ao cliente para acompanhamento\n• O retorno é feito por e-mail em até 5 dias úteis\n• Sempre confirme os dados de contato do cliente\n\n🔍 Precisa de um modelo específico? Consulte os scripts de protocolo!`,
            
            'script': `Posso ajudá-lo a encontrar ou criar scripts! 🎯\n\n**Para usar scripts existentes:**\n1. Navegue até "Scripts de Atendimento"\n2. Use a busca para encontrar rapidamente\n3. Clique em "Copiar" ou "Usar"\n\n**Para criar novos scripts:**\n1. Clique em "Novo Script"\n2. Adicione título, categoria e conteúdo\n3. Use formatação para melhor legibilidade\n4. Salve para uso futuro\n\n✨ Dica: Marque os scripts mais usados como favoritos!`,
            
            'como': `Para otimizar seu atendimento: 🚀\n\n1. **Busque rapidamente:** Use Ctrl+F ou a barra de busca\n2. **Organize:** Crie scripts personalizados por categoria\n3. **Favoritos:** Marque os scripts mais usados\n4. **Histórico:** Acompanhe seus scripts mais utilizados\n5. **Pausas:** Programe suas pausas para maior produtividade\n\n💎 Lembre-se: Cada atendimento é uma oportunidade de excelência!`,
            
            'ajuda': `Estou aqui para ajudar! 🤖\n\nPosso auxiliar com:\n• Sugestões de scripts\n• Ajustes de texto\n• Modelos de resposta\n• Organização do atendimento\n\n**Comandos úteis:**\n• "Script para [situação]"\n• "Modelo de [tipo de resposta]"\n• "Como lidar com [cenário]"\n• "Dicas para [tipo de atendimento]"\n\n💡 Experimente perguntar de forma específica!`,
            
            'default': `Olá! Sou o Kant, seu assistente de IA para atendimento Diamante! 💎\n\nPosso ajudá-lo a:\n• Encontrar scripts adequados\n• Sugerir respostas personalizadas\n• Melhorar sua produtividade\n• Organizar seu fluxo de trabalho\n\n**Experimente perguntar:**\n• "Preciso de um script para cancelamento"\n• "Como lidar com cliente insatisfeito?"\n• "Modelo de protocolo de atendimento"\n• "Dicas para atendimento eficiente"\n\nEstou aqui para tornar seu trabalho mais fácil e eficaz! ✨`
        };
        
        for (const [key, response] of Object.entries(responses)) {
            if (lowerMessage.includes(key)) {
                return response;
            }
        }
        
        // Resposta generativa
        return `Entendi sua solicitação! 🤔\n\nBaseado no contexto de atendimento, recomendo:\n\n✅ **Clareza:** Use linguagem objetiva e direta\n✅ **Empatia:** Mantenha tom cordial e compreensivo\n✅ **Precisão:** Confirme todas as informações\n✅ **Profissionalismo:** Siga os protocolos estabelecidos\n✅ **Follow-up:** Sempre forneça canais de acompanhamento\n\n💡 **Dica extra:** Consulte nossos scripts específicos para ter respostas completas e padronizadas!\n\nPrecisa de ajuda com algo mais específico? Estou aqui para ajudar! 🚀`;
    }

    addMessage(content, sender) {
        const messagesContainer = document.getElementById('chatMessages');
        const messageId = 'msg-' + Date.now();
        
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${sender}`;
        messageDiv.id = messageId;
        
        const avatar = sender === 'user' ? '👤' : '💎';
        const senderName = sender === 'user' ? 'Você' : 'Kant';
        const time = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        
        // Processa markdown
        const processedContent = marked.parse(content);
        
        messageDiv.innerHTML = `
            <div class="message-header">
                <div class="message-avatar">${avatar}</div>
                <span class="message-sender">${senderName}</span>
                <span class="message-time">${time}</span>
                ${sender === 'bot' ? `<button class="message-copy" title="Copiar mensagem"><i class="fas fa-copy"></i></button>` : ''}
            </div>
            <div class="message-content">${processedContent}</div>
        `;
        
        messagesContainer.appendChild(messageDiv);
        
        if (sender === 'bot') {
            messageDiv.querySelector('.message-copy').addEventListener('click', () => {
                this.copyMessage(content);
            });
        }
        
        this.scrollToBottom();
        
        this.messages.push({
            id: messageId,
            content,
            sender,
            time: new Date().toISOString()
        });
        
        const welcome = document.querySelector('.chat-welcome');
        if (welcome) {
            welcome.style.opacity = '0';
            setTimeout(() => welcome.remove(), 300);
        }
    }

    showTypingIndicator() {
        if (this.isTyping) return;
        
        this.isTyping = true;
        const messagesContainer = document.getElementById('chatMessages');
        
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message bot typing';
        typingDiv.innerHTML = `
            <div class="message-header">
                <div class="message-avatar">💎</div>
                <span class="message-sender">Kant</span>
                <span class="message-time">Digitando...</span>
            </div>
            <div class="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
            </div>
        `;
        
        messagesContainer.appendChild(typingDiv);
        this.scrollToBottom();
    }

    hideTypingIndicator() {
        this.isTyping = false;
        const typing = document.querySelector('.typing');
        if (typing) {
            typing.remove();
        }
    }

    scrollToBottom() {
        const messagesContainer = document.getElementById('chatMessages');
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }

    copyMessage(content) {
        navigator.clipboard.writeText(content).then(() => {
            if (window.app && window.app.showNotification) {
                window.app.showNotification('Mensagem copiada!', 'success');
            }
        }).catch(err => {
            console.error('Erro ao copiar:', err);
        });
    }

    clearChat() {
        if (confirm('Tem certeza que deseja limpar toda a conversa?')) {
            const messagesContainer = document.getElementById('chatMessages');
            messagesContainer.innerHTML = `
                <div class="chat-welcome">
                    <div class="welcome-icon">💎</div>
                    <h2>Olá, eu sou o Kant!</h2>
                    <p>Seu assistente de IA para atendimento Diamante. Como posso ajudar você hoje?</p>
                    <div class="quick-questions">
                        <button class="quick-question" data-question="Sugira um script para cancelamento">
                            <i class="fas fa-ban"></i>
                            Cancelamento
                        </button>
                        <button class="quick-question" data-question="Como lidar com cliente insatisfeito">
                            <i class="fas fa-user-frown"></i>
                            Cliente Insatisfeito
                        </button>
                        <button class="quick-question" data-question="Modelo de protocolo">
                            <i class="fas fa-file-contract"></i>
                            Protocolo
                        </button>
                    </div>
                </div>
            `;
            
            // Rebind quick questions
            document.querySelectorAll('.quick-question').forEach(btn => {
                btn.addEventListener('click', () => {
                    const question = btn.dataset.question;
                    this.addMessage(question, 'user');
                    this.sendToAI(question);
                });
            });
            
            this.messages = [];
            localStorage.removeItem('chatHistory_' + this.sessionId);
            
            if (window.app && window.app.showNotification) {
                window.app.showNotification('Conversa limpa com sucesso!', 'success');
            }
        }
    }

    saveHistory() {
        const recentMessages = this.messages.slice(-50);
        localStorage.setItem('chatHistory_' + this.sessionId, JSON.stringify(recentMessages));
    }

    loadHistory() {
        const saved = localStorage.getItem('chatHistory_' + this.sessionId);
        if (saved) {
            try {
                this.messages = JSON.parse(saved);
                this.renderHistory();
            } catch (e) {
                console.error('Erro ao carregar histórico:', e);
            }
        }
    }

    renderHistory() {
        const messagesContainer = document.getElementById('chatMessages');
        
        const welcome = document.querySelector('.chat-welcome');
        if (welcome) welcome.remove();
        
        this.messages.forEach(msg => {
            const messageDiv = document.createElement('div');
            messageDiv.className = `message ${msg.sender}`;
            
            const avatar = msg.sender === 'user' ? '👤' : '💎';
            const senderName = msg.sender === 'user' ? 'Você' : 'Kant';
            const time = new Date(msg.time).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
            const processedContent = marked.parse(msg.content);
            
            messageDiv.innerHTML = `
                <div class="message-header">
                    <div class="message-avatar">${avatar}</div>
                    <span class="message-sender">${senderName}</span>
                    <span class="message-time">${time}</span>
                    ${msg.sender === 'bot' ? `<button class="message-copy" title="Copiar mensagem"><i class="fas fa-copy"></i></button>` : ''}
                </div>
                <div class="message-content">${processedContent}</div>
            `;
            
            if (msg.sender === 'bot') {
                messageDiv.querySelector('.message-copy').addEventListener('click', () => {
                    this.copyMessage(msg.content);
                });
            }
            
            messagesContainer.appendChild(messageDiv);
        });
        
        this.scrollToBottom();
    }
}

// Inicializa o chatbot quando a seção de chat estiver ativa
document.addEventListener('DOMContentLoaded', () => {
    const observer = new MutationObserver((mutations) => {
        mutations.forEach(mutation => {
            if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                const chatSection = document.getElementById('chatSection');
                if (chatSection.classList.contains('active') && !window.chatBot) {
                    window.chatBot = new ChatBot();
                }
            }
        });
    });
    
    const chatSection = document.getElementById('chatSection');
    if (chatSection) {
        observer.observe(chatSection, { attributes: true });
    }
    
    if (chatSection.classList.contains('active')) {
        window.chatBot = new ChatBot();
    }
});