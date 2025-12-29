// scripts.js - Sistema Completo de Atendimento Diamante

class AtendimentoDiamante {
    constructor() {
        this.scripts = this.loadDefaultScripts();
        this.customScripts = this.loadCustomScripts();
        this.currentFilter = 'all';
        this.currentView = 'grid';
        this.selectedScript = null;
        this.searchHistory = JSON.parse(localStorage.getItem('searchHistory') || '[]');
        this.pauseTimes = JSON.parse(localStorage.getItem('pauseTimes') || '[]');
        this.notificationsEnabled = localStorage.getItem('notificationsEnabled') !== 'false';
        this.soundEnabled = localStorage.getItem('soundEnabled') === 'true';
        this.history = JSON.parse(localStorage.getItem('usageHistory') || '[]');
        this.favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
        this.currentTheme = localStorage.getItem('theme') || 'diamante';
        this.pauseCheckInterval = null;
        this.pauseNotificationShown = false;
        
        this.init();
    }

    // Adicione esta função no início da classe (após o constructor)
setupNotifications() {
    this.notifications = JSON.parse(localStorage.getItem('notifications') || '[]');
    this.unreadCount = this.notifications.filter(n => !n.read).length;
    this.updateNotificationBadge();
    
    // Solicitar permissão para notificações do navegador
    this.requestNotificationPermission();
}

requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
                this.showNotification('Notificações ativadas! Você receberá alertas importantes.', 'success');
            }
        });
    }
}

// Adicione este método para criar notificações
createNotification(title, message, type = 'info') {
    const notification = {
        id: 'notif-' + Date.now(),
        title,
        message,
        type,
        timestamp: new Date().toISOString(),
        read: false
    };
    
    this.notifications.unshift(notification);
    this.unreadCount++;
    
    // Limita a 50 notificações
    if (this.notifications.length > 50) {
        this.notifications.pop();
    }
    
    localStorage.setItem('notifications', JSON.stringify(this.notifications));
    this.updateNotificationBadge();
    
    // Notificação do navegador
    this.showBrowserNotification(title, message);
    
    // Notificação no site
    this.showNotification(message, type);
    
    return notification;
}

showBrowserNotification(title, message) {
    if ('Notification' in window && Notification.permission === 'granted') {
        const icon = 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>💎</text></svg>';
        
        const notification = new Notification(title, {
            body: message,
            icon: icon,
            tag: 'diamante-notification'
        });
        
        notification.onclick = () => {
            window.focus();
            this.showNotificationsPanel();
        };
        
        setTimeout(() => notification.close(), 5000);
    }
}

updateNotificationBadge() {
    const badge = document.querySelector('.notification-count');
    if (badge) {
        const wasZero = badge.textContent === '0' || badge.textContent === '';
        const nowHasNotifications = this.unreadCount > 0;
        
        badge.textContent = this.unreadCount > 0 ? this.unreadCount : '0';
        badge.style.display = this.unreadCount > 0 ? 'flex' : 'none';
        
        // Anima quando recebe primeira notificação
        if (wasZero && nowHasNotifications) {
            badge.classList.add('pulse');
            setTimeout(() => badge.classList.remove('pulse'), 3000);
        }
    }
}

showNotificationsPanel() {
    // Cria o painel de notificações se não existir
    let panel = document.getElementById('notificationsPanel');
    
    if (!panel) {
        panel = document.createElement('div');
        panel.id = 'notificationsPanel';
        panel.className = 'notifications-panel';
        document.body.appendChild(panel);
        
        // Adiciona CSS dinamicamente
        const style = document.createElement('style');
        style.textContent = `
            .notifications-panel {
                position: fixed;
                top: 70px;
                right: 20px;
                width: 400px;
                max-height: 500px;
                background: var(--bg-card);
                border-radius: var(--border-radius-lg);
                border: 1px solid var(--border-color);
                box-shadow: var(--shadow-xl);
                z-index: 3000;
                display: none;
                overflow: hidden;
            }
            
            .notifications-panel.active {
                display: flex;
                flex-direction: column;
                animation: slideDown 0.3s ease;
            }
            
            @keyframes slideDown {
                from {
                    opacity: 0;
                    transform: translateY(-20px);
                }
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }
            
            .notifications-header {
                padding: var(--spacing-lg);
                border-bottom: 1px solid var(--border-color);
                display: flex;
                align-items: center;
                justify-content: space-between;
            }
            
            .notifications-header h3 {
                color: var(--text-primary);
                margin: 0;
                font-size: var(--font-size-lg);
            }
            
            .clear-notifications {
                background: none;
                border: none;
                color: var(--primary-color);
                cursor: pointer;
                font-size: var(--font-size-sm);
                padding: var(--spacing-xs) var(--spacing-sm);
                border-radius: var(--border-radius-sm);
                transition: all var(--transition-fast);
            }
            
            .clear-notifications:hover {
                background: var(--bg-tertiary);
            }
            
            .notifications-list {
                flex: 1;
                overflow-y: auto;
                max-height: 400px;
            }
            
            .notification-item {
                padding: var(--spacing-md);
                border-bottom: 1px solid var(--border-color);
                transition: all var(--transition-fast);
                cursor: pointer;
            }
            
            .notification-item:hover {
                background: var(--bg-tertiary);
            }
            
            .notification-item.unread {
                background: rgba(99, 102, 241, 0.1);
            }
            
            .notification-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                margin-bottom: var(--spacing-xs);
            }
            
            .notification-title {
                font-weight: 600;
                color: var(--text-primary);
                font-size: var(--font-size-sm);
            }
            
            .notification-time {
                font-size: var(--font-size-xs);
                color: var(--text-secondary);
            }
            
            .notification-message {
                color: var(--text-secondary);
                font-size: var(--font-size-sm);
                line-height: 1.4;
            }
            
            .notification-empty {
                padding: var(--spacing-xl);
                text-align: center;
                color: var(--text-secondary);
            }
            
            .notification-empty i {
                font-size: 3rem;
                margin-bottom: var(--spacing-md);
                color: var(--text-light);
            }
        `;
        document.head.appendChild(style);
    }
    
    // Atualiza o conteúdo do painel
    this.updateNotificationsPanel();
    
    // Mostra o painel
    panel.classList.add('active');
    
    // Fecha ao clicar fora
    const closePanel = (e) => {
        if (!panel.contains(e.target) && e.target !== document.getElementById('notificationBtn')) {
            panel.classList.remove('active');
            document.removeEventListener('click', closePanel);
        }
    };
    
    setTimeout(() => {
        document.addEventListener('click', closePanel);
    }, 100);
}

updateNotificationsPanel() {
    const panel = document.getElementById('notificationsPanel');
    if (!panel) return;
    
    if (this.notifications.length === 0) {
        panel.innerHTML = `
            <div class="notifications-header">
                <h3>Notificações</h3>
                <button class="clear-notifications" id="clearAllNotifications">Limpar</button>
            </div>
            <div class="notification-empty">
                <i class="fas fa-bell-slash"></i>
                <p>Nenhuma notificação</p>
            </div>
        `;
    } else {
        panel.innerHTML = `
            <div class="notifications-header">
                <h3>Notificações</h3>
                <div>
                    <button class="clear-notifications" id="markAllRead">Marcar todas como lidas</button>
                    <button class="clear-notifications" id="clearAllNotifications">Limpar</button>
                </div>
            </div>
            <div class="notifications-list">
                ${this.notifications.map(notif => `
                    <div class="notification-item ${notif.read ? '' : 'unread'}" data-id="${notif.id}">
                        <div class="notification-header">
                            <div class="notification-title">
                                ${this.getNotificationIcon(notif.type)} ${notif.title}
                            </div>
                            <div class="notification-time">
                                ${this.formatTimeAgo(new Date(notif.timestamp))}
                            </div>
                        </div>
                        <div class="notification-message">${notif.message}</div>
                    </div>
                `).join('')}
            </div>
        `;
    }
    
    // Adiciona eventos
    panel.querySelectorAll('.notification-item').forEach(item => {
        item.addEventListener('click', () => {
            const id = item.dataset.id;
            this.markNotificationAsRead(id);
            item.classList.remove('unread');
        });
    });
    
    document.getElementById('markAllRead')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.markAllNotificationsAsRead();
    });
    
    document.getElementById('clearAllNotifications')?.addEventListener('click', (e) => {
        e.stopPropagation();
        this.clearAllNotifications();
    });
}

getNotificationIcon(type) {
    const icons = {
        'success': '✅',
        'error': '❌',
        'warning': '⚠️',
        'info': '💡',
        'pause': '⏰'
    };
    return icons[type] || '📢';
}

formatTimeAgo(date) {
    const now = new Date();
    const diff = now - date;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'Agora';
    if (minutes < 60) return `${minutes} min atrás`;
    if (hours < 24) return `${hours} h atrás`;
    return `${days} d atrás`;
}

markNotificationAsRead(id) {
    const notification = this.notifications.find(n => n.id === id);
    if (notification && !notification.read) {
        notification.read = true;
        this.unreadCount--;
        localStorage.setItem('notifications', JSON.stringify(this.notifications));
        this.updateNotificationBadge();
    }
}

markAllNotificationsAsRead() {
    this.notifications.forEach(notif => notif.read = true);
    this.unreadCount = 0;
    localStorage.setItem('notifications', JSON.stringify(this.notifications));
    this.updateNotificationBadge();
    this.updateNotificationsPanel();
    this.showNotification('Todas as notificações marcadas como lidas', 'success');
}

clearAllNotifications() {
    if (confirm('Tem certeza que deseja limpar todas as notificações?')) {
        this.notifications = [];
        this.unreadCount = 0;
        localStorage.setItem('notifications', JSON.stringify(this.notifications));
        this.updateNotificationBadge();
        this.updateNotificationsPanel();
        this.showNotification('Notificações limpas', 'success');
    }
}

    // CARREGA TODOS OS SCRIPTS DO SEU ARQUIVO
    loadDefaultScripts() {
        return [
            {
                id: '1',
                title: "SAUDAÇÕES",
                content: `Bom dia xxx, tudo bem?\n\nBoa tarde xxx, tudo bem?\n\nBoa noite xxx, tudo bem?\n\nEu estou bem, obrigado por perguntar!\n\nEm que posso te ajudar neste momento?`,
                category: "geral",
                tags: ["saudação", "inicio", "cumprimento"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '2',
                title: "SOLICITAÇÃO DE DADOS",
                content: `📧📞 O seu e-mail e o seu telefone estão atualizados?\n\n📩 Você pode me informar o seu e-mail e o seu telefone, por favor?\n\n🕐 Pode me informar o seu e-mail, o seu telefone e o melhor horário para contato, por gentileza?`,
                category: "dados",
                tags: ["informação", "contato", "dados"],
                usageCount: 0,
                favorite: true,
                createdAt: new Date().toISOString()
            },
            {
                id: '3',
                title: "AUDIO 🎧 | Solicitação por Mensagens de texto 📝",
                content: `Por gentileza, responda com mensagens de texto 📲, pois não conseguimos reproduzir os áudios 🎧. Assim fica mais fácil para a gente responder rapidinho! 😉 Muito obrigado pela compreensão! 🙏✨`,
                category: "geral",
                tags: ["audio", "texto", "solicitação"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '4',
                title: "PROTOCOLO - REGISTRO",
                content: `• Modelo ∙ N2\n\nEncaminhei a ocorrência de XXXXXX para a área interna da Natura. Eles têm até o dia XXXX para analisar e finalizar a tratativa. ⏳✅\n\nLembre-se que as demais informações chegarão para você por e-mail. É só aguardar e acompanhar por lá. 📧👀\n\nOBS: Caso não receba as informações por e-mail até o prazo informado, você pode retornar um dia depois com o protocolo para que possamos verificar e te atualizar. 🔄📞\n\nO protocolo da ocorrência é XXXXX. 🆔`,
                category: "protocolo",
                tags: ["protocolo", "registro", "ocorrência", "n2"],
                usageCount: 0,
                favorite: true,
                createdAt: new Date().toISOString()
            },
            {
                id: '5',
                title: "DESCULPA",
                content: `🙏 Peço desculpas pelo transtorno em nome da Natura! Estou aqui para ajudar da melhor forma possível e garantir que tudo seja resolvido. 💛`,
                category: "geral",
                tags: ["desculpa", "empatia", "atendimento"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '6',
                title: "Dados - Confirmação.",
                content: `📝 Para que eu possa seguir com o atendimento, você poderia me informar o seu CPF e nome completo, por gentileza?`,
                category: "dados",
                tags: ["cpf", "nome", "confirmação"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '7',
                title: "Recalculo / Promoção Não Aplicada",
                content: `🔖 Promoção não aplicada\n\nPara analisarmos a solicitação, por gentileza, encaminhe as seguintes informações:\n\n📦 Número do pedido:\n🏷️ Código do produto e quantidade atingida:\n💰 Valor devido:\n💳 Valor cobrado:\n📧 E-mail:\n📞 Telefone:\n🛍️ Promoção de revista ou app?:\n📸 Evidência (print ou foto):\n\n🧾 Recálculo da nota fiscal\n\nPor favor, informe os dados abaixo para darmos sequência:\n\n📦 Número do pedido:\n📆 Ciclo:\n🧾 Nota Fiscal (NF):\n📦 Produto:\n💳 Valor cobrado: R$\n✅ Valor correto: R$`,
                category: "problemas",
                tags: ["recalculo", "promoção", "nota fiscal"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '8',
                title: "Defeito - Solicitação | Beedoo",
                content: `🔧 Para que eu possa abrir a sua solicitação de defeito, preciso que me ajude com as seguintes informações:\n\n📦 Número do pedido:\n🏷️ Código do produto + quantidade:\n🔢 Lote:\n📅 Validade:\n📦 Estado da caixa do pedido:\n⚖️ Está cheio, vazio ou pela metade?:\n⚠️ Descrição do defeito:\n📸 Foto do produto com defeito:\n📞 Telefone para contato:\n📧 E-mail para contato:\n\n👉 Você consegue me passar esses dados, por gentileza?\nhttps://naturaeavon.beedoo.io/wiki/447144/acuracidade-manifestacoes-de-qualidade`,
                category: "problemas",
                tags: ["defeito", "beedoo", "qualidade"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '9',
                title: "Produto - FALTA",
                content: `📝 Para que eu consiga abrir a sua solicitação de falta de produto, vou precisar de algumas informações:\n\n* 📦 Número do pedido:\n* 🏷️ Código do produto + quantidade:\n\n👉 Você consegue me passar esses dados, por gentileza?`,
                category: "problemas",
                tags: ["falta", "produto", "solicitação"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '10',
                title: "CHECKLIST PARA FALTA - PRODUTO FATURADO | Beedoo",
                content: `Informações para implementar na tabulação.\n\n* Número do pedido:\n* Item(s) faltante(s) (Nome do produto + Código):\n* Item consta na NF?:\n* Quantidade de caixas a ser entregue no pedido:\n  :Exemplo de sondagem:  seu pedido deveria ter quantos volumes (caixas) no total? E quantos você recebeu?\n\n* Caixas lacradas ou com sinal de violação?:\n* Item faz parte de kit? Se sim, informar nome do kit e qual item faltou:\n* Recebeu produto a mais? Se sim, informar Código + Nome do produto:\n* Quem realizou a captação do pedido?:\n\nhttps://naturaeavon.beedoo.io/wiki/322392/pos-compra`,
                category: "problemas",
                tags: ["checklist", "falta", "beedoo", "faturado"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '11',
                title: "Protocolo Aberto",
                content: `📨 A ocorrência foi direcionada para o setor responsável.\n📝 Número do protocolo: xxxxxx\n⏳ Previsão para conclusão e resposta: até o dia xx/xx.\n\nO retorno será feito por e-mail. ✉️\n\n🔔 Lembrando que esse é apenas o prazo limite para a resposta — nossa equipe costuma entrar em contato bem antes da data informada! 😉`,
                category: "protocolo",
                tags: ["protocolo", "aberto", "retorno"],
                usageCount: 0,
                favorite: true,
                createdAt: new Date().toISOString()
            },
            {
                id: '12',
                title: "TRANSPORTE - ATRASO",
                content: `**  Analise – Solicitar pedido  **\n\n• Análise – Solicitar pedido 🔍\n\nCompreendo, irei analisar em sistema. Poderia me informar o número do pedido para que eu possa verificar? 📝\n\n• Um momento – Análise ⏳\n\nObrigado! Por gentileza, peço que aguarde um momento enquanto verifico. 😊🕒\n\n• Informar que será registrado 🛠️\n\nPeço desculpas pelo transtorno causado. Registrarei uma ocorrência sobre o atraso na entrega para que a área responsável faça a análise e retorne uma posição pelo seu e-mail. 📧\n\n• Retorno – Pedido dentro do prazo ✅\n\nVerifiquei no sistema e o pedido está dentro do prazo para recebimento. Sendo assim, apenas deixarei essa informação registrada. ✔️`,
                category: "problemas",
                tags: ["transporte", "atraso", "entrega"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '13',
                title: "VALE-PONTOS",
                content: `• Produto virou vale pontos 🎁\n\nEu verifiquei no sistema e consta que o seu produto foi convertido em vale pontos para que você possa resgatar outro produto. 🔄\n\n• Enviar para o N2 – Não virou vale pontos 🚫\n\nComo já passou o prazo de dois ciclos e o produto não foi convertido em vale pontos, irei registrar uma ocorrência para que a área interna da Natura faça uma análise. 📝🔍`,
                category: "informacao",
                tags: ["vale-pontos", "conversão", "resgate"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '14',
                title: "CANCELAMENTO DE PEDIDO",
                content: `• Solicitar pedido 🛒\n\nQual o número do pedido que você deseja cancelar? ❓\n\n• Motivo do cancelamento ❗\n\nQual é o motivo do cancelamento do pedido? 📝\n\n• Confirmação combinado 🤝\n\nConsta no sistema que é um pedido combinado. Sendo assim, se eu solicitar o cancelamento de um, ambos serão cancelados. Posso prosseguir com o cancelamento? ⚠️\n\n• Pedido cancelado ✅\n\nEu registrei a ocorrência no sistema. Seu pedido foi cancelado. A confirmação será enviada para você por e-mail, junto com o número do protocolo. 📧\n\n• Cancelamento de pedido em transporte 🚚\n\nEu registrei a solicitação de cancelamento. A confirmação chegará por e-mail, junto com o número do protocolo. Como consta que seu pedido está em transporte, ele será devolvido para a Natura até o dia XXXXX. 📦\n\n• Erro 20 – Preparação da caixa ⚠️\n\nAo registrar o cancelamento, infelizmente ocorreu um erro. Peço que você retorne assim que o seu pedido estiver em transporte. Você pode acompanhar o status pelo App/Site. 📲`,
                category: "cancelamento",
                tags: ["cancelamento", "pedido", "transporte"],
                usageCount: 0,
                favorite: true,
                createdAt: new Date().toISOString()
            },
            {
                id: '15',
                title: "PRAZO EXPIRADO",
                content: `Verifiquei aqui com muito cuidado o seu caso, e quero te explicar direitinho o que aconteceu.\n\nInfelizmente, não será possível abrir um protocolo para essa solicitação 😔, pois o prazo para abertura desse chamado é de 15 a 30 dias corridos após o recebimento do pedido.\n\nEntendo que essa não é a resposta que você esperava, e sinto muito mesmo por isso. 💛 Em nome da Natura, peço sinceras desculpas pelo transtorno causado.\n\nSe tiver qualquer outra dúvida, estou aqui pra isso, tá bom? 💬🌷`,
                category: "geral",
                tags: ["prazo", "expirado", "protocolo"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '16',
                title: "TRANSFERÊNCIA - SEMENTE 🌱",
                content: `Oii! Tudo bem por aí?\nEntão, vi aqui que seu atendimento é referente ao nível Semente, e tem uma equipe certinha que cuida dessa parte.\nVou te encaminhar pra eles agora, tá? Assim você já recebe a ajuda certinha. 💚`,
                category: "transferencia",
                tags: ["transferência", "semente", "nível"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '17',
                title: "TRANSFERÊNCIA - BRONZE 🥉",
                content: `E aí, tudo tranquilo?\nSeu atendimento é relacionado ao nível Bronze, e quem cuida disso é um outro time especializado.\nJá tô te transferindo pra eles, beleza? Daqui a pouco te atendem direitinho. ✨`,
                category: "transferencia",
                tags: ["transferência", "bronze", "nível"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '18',
                title: "TRANSFERÊNCIA - PRATA 🥈",
                content: `Opa! Como você tá?\nVi aqui que sua solicitação é do nível Prata, e quem atende por aqui é um time diferente que cuida desse perfil.\nVou te encaminhar pra eles agora, rapidinho! Qualquer coisa, tô por aqui. 😉`,
                category: "transferencia",
                tags: ["transferência", "prata", "nível"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '19',
                title: "TRANSFERÊNCIA - OURO 🥇",
                content: `Oii! Tudo certinho?\nSeu atendimento é do nível Ouro, e tem um setor específico que acompanha esses casos.\nJá vou te direcionar pra equipe certa, que vai te dar aquela força! 🧡`,
                category: "transferencia",
                tags: ["transferência", "ouro", "nível"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '20',
                title: "TRANSFERÊNCIA - REDE NATURA 🚀🌿",
                content: `Para que você consiga prosseguir com a sua solicitação, será necessário que você entre em contato diretamente o Rede Natura, tudo bem?\n\nVocê pode fazer isso de duas maneiras simples e práticas:\n\n📞 Pelo telefone: 0800-011-5566, onde eles vão te atender com toda atenção e agilidade que você merece.\n💬 Ou pelo chat online acessando o link: https://www.natura.com.br/ajuda-e-contato\n✨você pode falar com um atendente quando preferir!`,
                category: "transferencia",
                tags: ["transferência", "rede natura", "contato"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '21',
                title: "Bloqueios Diversos | Beedoo",
                content: `CASOS PARA CONSULTORAS COM QUAISQUER OUTRO TIPO DE BLOQUEIO EM SUA CONTA, SEGUE A WIKI:\n\nhttps://naturaeavon.beedoo.io/wiki/443020/bloqueio-e-desbloqueio-de-cadastro`,
                category: "informacao",
                tags: ["bloqueio", "beedoo", "cadastro"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '22',
                title: "Emana Pay | Beedoo",
                content: `Atendimento Emana Pay - Situações e quando fazer:\ncasos para a consultora com problemas no emana pay, segue a wiki.\n\nhttps://naturaeavon.beedoo.io/wiki/346278/emana-pay`,
                category: "informacao",
                tags: ["emana pay", "beedoo", "pagamento"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '23',
                title: "Encerramento",
                content: `O protocolo do seu atendimento é xxxxxxxxxxxxxxx\n\nEu agradeço pela sua atenção e paciência! Foi um prazer falar com você hoje! 💖🥰\nQuero lembrar que até amanhã você pode receber no seu WhatsApp uma pesquisa para avaliar o meu atendimento.\nAs estrelas ⭐ que você der são muito importantes para o meu desenvolvimento dentro da empresa.\nAvaliações de 4 a 5 estrelas significam que consegui te atender bem! 💖⭐\nFicarei aguardando sua avaliação com muito carinho!⭐`,
                category: "geral",
                tags: ["encerramento", "finalização", "avaliação"],
                usageCount: 0,
                favorite: true,
                createdAt: new Date().toISOString()
            },
            {
                id: '24',
                title: "CESSAMENTO - CESSADO",
                content: `Seu cadastro foi cessado por inatividade, pois você ficou muito tempo sem passar pedidos.\n\nSe desejar voltar a revender, por gentileza, acesse o site:\n👉 http://www.natura.com.br/cadastre-se\n e preencha os seus dados.\n\nCaso não consiga concluir o cadastro porque informa que o CPF já está registrado, entre em contato com a nossa central pelo número: 📞 0800–762–8872.\n\nFuncionamos de segunda a sexta, das 07:00 às 22:00, e aos sábados, das 09:00 às 20:00.`,
                category: "informacao",
                tags: ["cessamento", "cadastro", "reativação"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '25',
                title: "Bloqueio 4 - Restrição de acesso por política interna.",
                content: `Após a análise, identificamos que o cadastro foi bloqueado em função de critérios internos estabelecidos pela empresa.\nSabemos que isso pode gerar dúvidas e desconforto, mas, neste caso, o sistema não permite a continuidade do processo nem a reversão do bloqueio.\nAgradecemos pela compreensão e seguimos à disposição para ajudar no que for possível com outras informações ou necessidades.`,
                category: "informacao",
                tags: ["bloqueio", "política", "restrição"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '26',
                title: "Bloqueio 5 - Cadastro com Fraude confirmada",
                content: `🌿 Agradecemos seu interesse em atuar como Consultor(a) Natura!\n\nApós uma análise interna do seu cadastro, informamos que, conforme as políticas vigentes da empresa, no momento não foi possível efetivar sua ativação.\n\n📌 Ressaltamos que, de acordo com essas diretrizes, este processo não está elegível para reanálise ou desbloqueio.\n\nAgradecemos sua compreensão 💚 e permanecemos à disposição para quaisquer dúvidas ou esclarecimentos.`,
                category: "informacao",
                tags: ["bloqueio", "fraude", "cadastro"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '27',
                title: "Bloqueio 19 - FIDC Ipanema",
                content: `🚫 Cadastro Bloqueado 🚫\n\n⚠️ Identificamos que seu cadastro está bloqueado por conta de títulos em aberto que foram cedidos para empresas parceiras.\n\n📌 Para resolver essa situação, pedimos que você entre em contato diretamente com a empresa FIDC Ipanema, que está cuidando da negociação desses débitos.\n\n✅ Aqui estão os dados para facilitar seu contato:\n\n📞 Telefone e WhatsApp: 0800 025 0000\n🕗 Horário de Atendimento:\n  • Segunda a sexta: 8h às 20h\n  • Sábado: 8h às 14h\n  • (Exceto feriados)\n🌐 Site: https://negocieipanema.com.br/\n\n📧 E-mail: contato@negocieipanema.com.br\n\n✅ Depois de pagar todos os boletos, lembre-se de solicitar a carta de quitação e nos encaminhar por aqui mesmo ou pelo e-mail: natconsultora@natura.net\n\nEstamos aqui para ajudar no que precisar! 🤝`,
                category: "informacao",
                tags: ["bloqueio", "fidc", "ipanema", "débitos"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '28',
                title: "Bloqueio 7",
                content: `Seu cadastro foi bloqueado devido a títulos vencidos. No momento, você só poderá realizar pedidos na modalidade à vista. 💳\n\nPara regularizar a situação, faça um acordo pelo site ou pelo aplicativo Minha Consultoria:\n\nAcesse a aba "Meus títulos"\n\nSelecione todos os boletos vencidos\n\nClique em "Formas de pagamento"\n\nLá você poderá escolher o meio de pagamento, a quantidade de parcelas, o prazo para a primeira parcela e as seguintes. 📅💰\n\nApós o pagamento da primeira parcela, em até 72 horas seu cadastro deverá ser desbloqueado. ⏳✅\n\nImportante: esse bloqueio altera sua modalidade comercial para à vista. Futuras análises serão realizadas e, para que seu cadastro seja liberado para outras modalidades, é fundamental que os pedidos sejam feitos e pagos corretamente. 🔄`,
                category: "informacao",
                tags: ["bloqueio", "títulos", "vencidos", "pagamento"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '29',
                title: "Falta de Interação",
                content: `🔖 Protocolo aberto: XXXXXXXXXXXXXXX\n\n💬 Devido à falta de interação no chat, nosso atendimento será encerrado.\n\n🌸 A Consultoria de Beleza agradece o seu contato!\n\n⏰ Nosso horário de atendimento:\n\n• Segunda a Sexta: 07:00 às 22:00\n• Sábado: 09:00 às 20:00\n\n🌞 Agradecemos o seu contato, querida consultora! Até breve! 👋✨`,
                category: "geral",
                tags: ["interação", "encerramento", "chat"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '30',
                title: "Impossibilidade Sistêmica",
                content: `💻 Devido a uma indisponibilidade no sistema, não será possível prosseguir com a sua solicitação neste momento.\n🙏 Pedimos desculpas pelo transtorno e contamos com a sua compreensão.\n\n⏳ Por gentileza, pedimos que retorne o contato em aproximadamente 1 hora, para que possamos dar continuidade à sua solicitação.\n\n📅 Nossa central funciona:\n\n* Segunda a Sexta: 07h às 22h\n* Sábado: 09h às 20h\n\n✨ Agradecemos a sua paciência e deixamos um abraço da Consultoria de Beleza!`,
                category: "problemas",
                tags: ["sistema", "indisponibilidade", "retorno"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '31',
                title: "SEM OS DADOS EM MÃOS",
                content: `💡 Caso você não tenha as informações necessárias em mãos agora, pedimos, por gentileza, que retorne mais tarde com os dados. Assim, conseguiremos dar continuidade ao seu atendimento sem causar congestionamento na fila.\n\n🙏 Pedimos desculpas pelo transtorno e agradecemos muito o seu contato.\n\n📅 Nosso horário de atendimento é:\n\n* Segunda a Sexta: 07h às 22h\n* Sábado: 09h às 20h\n\n✨ A Consultoria de Beleza deseja uma ótima tarde para você, querida consultora. Até breve! 🌷`,
                category: "geral",
                tags: ["dados", "retorno", "atendimento"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '32',
                title: "Pontuação - Aumento de pontos",
                content: `💳 Nós não temos autonomia para realizar o aumento dos seus pontos de crédito diretamente por aqui.\nMas fique tranquila, existem duas formas de conseguir esse aumento:\n\n1️⃣ Pagando os títulos em aberto (caso existam).\n2️⃣ Entrando em contato com a nossa assistente virtual pelo WhatsApp 📲 (11) 93036-0000 e solicitando o aumento de pontos.\n\n✨ Assim você conseguirá regularizar sua situação e aumentar seu limite com mais facilidade!`,
                category: "informacao",
                tags: ["pontuação", "limite", "crédito"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '33',
                title: "Reparações - Incorporação",
                content: `O sistema disponibilizou a incorporação como forma de reparação. Você já sabe como funciona? 🤔\n\nA incorporação é a disponibilização dos produtos danificados ou faltantes no seu pedido. Para resgatá-la, basta passar pedidos dentro de até 2 ciclos (não no próximo pedido, mas dentro de 2 ciclos).\nNo momento de passar o pedido, clique em "aceitar" e o produto será adicionado à sua caixa, totalmente sem custos! 🎁\nCaso você não consiga passar pedidos nesse prazo, ou se o produto incorporado não estiver disponível em estoque, ele será convertido em vale-pontos para que você possa resgatar brindes e outros produtos não promocionais. 🎟️\nLembre-se que, após a solução ser disponibilizada, não é possível alterá-la.\nVocê aceita essa forma de reparação? ✔️❓`,
                category: "informacao",
                tags: ["reparação", "incorporação", "produto"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '34',
                title: "Reparações - Nota de Crédito",
                content: `Nota de crédito é, como o próprio nome diz, um crédito disponível no sistema referente ao valor dos produtos que estavam danificados ou faltaram nos pedidos das consultoras. 💳\n\nEssa nota será abatida automaticamente pelo sistema no seu próximo pedido ou em um título já em aberto. Isso significa que você pagará apenas a diferença entre o valor do título e o valor da nota de crédito! ⚖️\n\nCom a nota de crédito, o valor fica disponível no seu cadastro e pode ser utilizado de três formas:\n\n* Abatido automaticamente no próximo pedido via boleto tradicional 📄\n* Solicitado o abatimento em boleto tradicional já em aberto 🧾\n* Solicitação de reembolso do valor em conta corrente do titular 💰\n\nImportante: o reembolso precisa ser feito em conta corrente em nome do titular, não sendo permitida conta conjunta. 🚫👥.`,
                category: "informacao",
                tags: ["reparação", "nota de crédito", "reembolso"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '35',
                title: "Status do Pedido",
                content: `🚨 Importante:\n\n• Essa solicitação só pode ser feita pelo sistema após o faturamento do pedido.\n\n⏳ Peço que aguarde a atualização do status para "faturado em transporte" no seu app/site para que possamos prosseguir com o seu caso. Tudo bem?\n\n⚠️ O sistema permite a abertura dessa solicitação somente após a entrega do pedido.\n\n📲 Aguarde a atualização do status para "entregue" no seu app/site e, por favor, retorne para continuarmos com o atendimento.`,
                category: "informacao",
                tags: ["status", "pedido", "faturamento"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '36',
                title: "Acordo de Pagamento",
                content: `💳 Para o parcelamento, você pode escolher a data da 1ª parcela entre: xx, xx, xx, xx ou xx/xxxx. Qual dessas datas fica melhor pra você? 😊\n\n💰 As opções de pagamento disponíveis são:\n\nXXx de R$ xxx,xx\nXXx de R$ xxx,xx\nXXx de R$ xxx,xx\nXXx de R$ xxx,xx\nXXx de R$ xxx,xx\nXXx de R$ xxx,xx\n\n✨ Me conta como você prefere prosseguir com a negociação, que vamos te ajudar rapidinho! 🙌`,
                category: "informacao",
                tags: ["acordo", "pagamento", "parcelamento"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '37',
                title: "Pedido Pendente por Crédito",
                content: `O pedido excedeu o limite de crédito. ⚠️\nSe o limite for reajustado até a data, o pedido será liberado. ✅\nCaso contrário, será cancelado automaticamente. ❌`,
                category: "problemas",
                tags: ["pedido", "crédito", "limite"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '38',
                title: "Crítica",
                content: `Obrigado pelo seu feedback! Sua crítica foi encaminhada para o setor responsável.\nProtocolo: xxxxxx.\n\nNeste caso, não há retorno, mas fique tranquilo(a), seu comentário será considerado para melhorar nossos serviços. 😊`,
                category: "geral",
                tags: ["crítica", "feedback", "protocolo"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '39',
                title: "Elogio",
                content: `Agradecemos muito a sua preferência! 💚\nSua solicitação será encaminhada ao setor responsável.\nProtocolo: xxxxxx.\n\nEstamos à disposição para ajudar no que precisar! 😊`,
                category: "geral",
                tags: ["elogio", "feedback", "protocolo"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '40',
                title: "Sugestão",
                content: `Sua sugestão é muito importante para nós! 🙌\nJá encaminhamos para o setor responsável.\nProtocolo: xxxxxx.\n\nObrigado por contribuir com a melhoria dos nossos serviços! 😊`,
                category: "geral",
                tags: ["sugestão", "feedback", "protocolo"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '41',
                title: "Squid - Atendimento N1 – Prestar informações | Beedoo",
                content: `📝 Orientações para Abertura de Chamado na Plataforma Squid\n\n• A CB Treinadora deve abrir chamado na plataforma de treinamentos Squid sempre que encontrar algum dos seguintes casos:\n\n🚩 Casos que devem gerar abertura de chamado:\n\n1️⃣ Problemas de agendamento e reagendamento\n2️⃣ Problemas técnicos na plataforma de transmissão\n3️⃣ Problemas com cálculo de pagamento ou regras de cálculo\n4️⃣ Dificuldades para subir a Nota Fiscal (NF)\n5️⃣ Dúvidas e/ou questionamentos sobre Relatórios automatizados de treinamentos realizados e/ou avaliação de treinamentos\n👉 Estes devem ser encaminhados diretamente para os canais de atendimento da Squid.\n\n📞 Canais de Atendimento Squid:\n\n• 📱 WhatsApp: +55 (11) 94897-2729\n• 📧 E-mail: meajuda.natura@squidit.com.br\n• 🔧 Procedimentos para abertura de chamado - Tabulação Nível 1 (N1):\n\n1️⃣ Categorizar:\n\n• Primeira Categoria: Apoio a Atividade\n• Segunda Categoria: Recursos de apoio\n• Motivo: Treinamento\n\n2️⃣ Detalhar (OBRIGATÓRIO):\nNo campo descrição, informe todas as informações prestadas e o motivo do contato.\n\n3️⃣ Selecionar solução manual N1:\nEscolher a opção Informação.\n\n4️⃣ Finalizar:\nClique em Salvar ocorrência para concluir a abertura do chamado.\n\nhttps://naturaeavon.beedoo.io/wiki/403201/consultora-de-beleza-treinadora`,
                category: "informacao",
                tags: ["squid", "treinamento", "beedoo", "n1"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '42',
                title: "Minha Loja - Atendimento | Beedoo",
                content: `🚨 Atenção, Consultora! 🚨\n\n🛒 Problemas relacionados a pedidos realizados na Minha Loja serão atendidos exclusivamente pela célula de atendimento via WhatsApp.\n\n📲 WhatsApp: +55 (11) 4389-9441\n\n✨ Importante:\nA consultora de beleza precisa informar o código de consultora.\n👉 Caso ela faça parte do projeto Minha Loja, será direcionada para o atendimento humano.\n\n💎 EXTRA – Comissão sobre compras online Avon 💎\n\n🌱 Semente: 20%\n🥉 Bronze: 30%\n🥈 Prata: 35%\n🥇 Ouro: 38%\n💎 Diamante: 38%\n\n🏡 Para todos os níveis, nas compras de Casa & Estilo, a comissão é de 15%.\nhttps://naturaeavon.beedoo.io/wiki/464839/minha-loja`,
                category: "informacao",
                tags: ["minha loja", "whatsapp", "comissão", "beedoo"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '43',
                title: "Tecnologia - B.O no Aplicativo | Beedoo",
                content: `📲 Para que possamos prosseguir com a solicitação, peço que me encaminhe os seguintes dados, por gentileza:\n\n📱 Qual o modelo do celular:\n🛠️ Versão do sistema operacional:\n📌 Qual o nome do aplicativo:\n🔢 Versão do aplicativo:\n🧹 Já realizou a limpeza de cache?:\n🔄 Já tentou reinstalar o aplicativo?:\n📸 Encaminhe uma evidência do problema:\n📞 Telefone para contato:\n📧 E-mail para contato:\n\n==============================================================================================================\n\nDados a parte para tabulação.\n\n* Data e hora: A evidência deve ser do mesmo dia do contato.\n* Descrever testes realizados com a consultora em linha conforme artigo Suporte:\n* Acesso via site: descrever qual o tipo de navegador está utilizando e qual a versão\n* Descrição detalhada do erro:\n\nhttps://naturaeavon.beedoo.io/wiki/322563/tecnologia-problemas-sites-e-apps`,
                category: "problemas",
                tags: ["tecnologia", "aplicativo", "beedoo", "suporte"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '44',
                title: "Acordo de Espera",
                content: `• Pedir para aguardar ⏳\n\nPeço que aguarde um momento, pois vou registrar as informações e logo retorno com você, tudo bem? 😊\n\nAguarde um momento, por gentileza, enquanto registro a solicitação no sistema. Caso necessário, estou à disposição. 📝💻\n\nAguarde um momento, por favor, enquanto verifico a informação no sistema. Caso precise, estou à disposição. 🔍📊\n\nA solicitação será encaminhada ao setor responsável. ✅\n\nProtocolo: xxxxxx. 🆔\n\n• Pedir um momento 🙏\n\nMais um momento, por gentileza, estou verificando a informação. 👀\n\nMais um momento, por gentileza, estou registrando a informação. 🖋️\n\nSó mais um momento, por gentileza, estou registrando as informações na ocorrência. Logo retorno com você. ⏳😊.`,
                category: "geral",
                tags: ["espera", "aguardar", "atendimento"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '45',
                title: "NOSSOS CONTATOS",
                content: `**  💄 CAN (Atendimento da consultora)  **\n\nTelefone: 0800 762 8872\n\nE-mail: natconsultora@natura.net\n\nHorário de atendimento: Segunda a Sexta das 7h as 22h – Sábados das 9h as 20h\n\n** 👩‍💻 ATO e CIN (Atendimento Líder e gerentes) **\n\nTelefone: 0800 776 0013\t\n\nE-mail: natgerente@natura.net \\ natlider@natura.net\n\nHorário de Atendimento: Segunda a Sexta das 8h as 00h\n\n**  💻EXCLUSIVO para Gerentes de Vendas e Gerentes de Mercado  **\n\nTelefone whatsapp: (11) 4389 7400 // Para atendimento, opção "1"\n\n**  📱 Nat whatsapp  **\n\nWhatsapp: 11 93036 0000\n\nHorário de Atendimento: 24 horas por dia, 7 dias por semana\n\n**  💳 Cartão de Crédito Emana Pay  **\n\nTelefone: 0800 777 0006\n\nHorário de Atendimento: Segunda a sábado, das 06h às 22h\n\n**  💰Central de Contas Emana Pay  **\n\nTelefone: 0800 445 0009\n\nHoriário de Atendimento: 24H por dia, 7 dias por semana\n\n**  🤝Central Social  **\n\nTelefone: 0800 042 0574\n\nHorário de Atendimento: 24H por dia, 7 dias por semana\n\n**  👩‍🎓 Atendimento Líder Bolsista  **\n\nWhatsapp: 0800 776 0013 (opção 4)\n\nHorário de Atendimento: Segunda a Sexta das 9h as 18h\n\n**  🫂 Ângela  **\n\nTelefone: (11) 94494-2415\n\n**  🗣️ Ligue câncer  **\n\nTelefone: 0800 042 0574\n\nHorário de Atendimento: 24H por dia, 7 dias por semana\n\n**  🧑‍💻 Consumidor Final (Rede Natura e SNAC)  **\n\nTelefone: 0800-011-5566\n\nCelular: 0300-711-5566 \\ Opção 1 SNAC - Opção 2 REDE\n\nAVON: 0800-708-2866\n\nHorário de Atendimento: Seg a Sex das 8h as 21h \\ Sábados das 9h as 15h\n\n**  🛍️ VAREJO  **\n\nTelefone: 0800-799-1929\n\nE-mail: natempresaria@natura.net\n\nHorário de Atendimento: Seg a Sex das 8h as 20h \\ Sábados das 9h as 20h`,
                category: "informacao",
                tags: ["contatos", "telefone", "email", "horário"],
                usageCount: 0,
                favorite: true,
                createdAt: new Date().toISOString()
            },
            {
                id: '46',
                title: "Desistência de Pedido - Antes da Nota",
                content: `❌ Não foi possível cancelar o seu pedido neste momento, pois a nota fiscal ainda não foi emitida e o pedido não foi faturado.\n\n⏳ Por favor, retorne assim que o status do pedido aparecer como "FATURADO E EM TRANSPORTE" para que possamos ajudar você..`,
                category: "cancelamento",
                tags: ["desistência", "nota fiscal", "faturamento"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '47',
                title: "Captação de Pedido - Link",
                content: `http://pedidoscan.natura.net/captacao/consultar_pedido_CRM.html?codConsultora=26320096&origem=1`,
                category: "informacao",
                tags: ["captação", "pedido", "link"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '48',
                title: "Contatos EmanaPay",
                content: `📞 Telefones de atendimento:\n\n* Negociação de boletos: 0800 646 2727\n* Cartão EmanaPay: 0800 777 0006\n* Contas EmanaPay: 0800 445 0009\n* Seguros: 0800 237 1368\n\n💬 Chat online: https://suac.com/?08000008005`,
                category: "informacao",
                tags: ["emanapay", "contatos", "telefone"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            },
            {
                id: '49',
                title: "Reembolso",
                content: `💸 Para que possamos realizar o reembolso, preciso que você me informe os seguintes dados:\n\n📝 Documento ( CPF ):\n🏦 Banco:\n🏤 Agência:\n💳 Conta (em nome do titular):\n\n👉 Você consegue me passar essas informações, por favor?`,
                category: "informacao",
                tags: ["reembolso", "dados bancários", "conta"],
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString()
            }
        ];
    }

    loadCustomScripts() {
        return JSON.parse(localStorage.getItem('customScripts') || '[]');
    }

    saveCustomScripts() {
        localStorage.setItem('customScripts', JSON.stringify(this.customScripts));
    }

    init() {
        this.applyTheme(this.currentTheme);
        this.bindEvents();
        this.setupNotifications(); // notificação
        this.renderScripts();
        this.setupSearch();
        this.setupQuickActions();
        this.loadPauses();
        this.startPauseChecker();
        this.showNotification('Bem-vindo ao Atendimento Diamante!', 'success');
        
        // Inicializa Chart.js se a seção de estatísticas estiver visível
        if (document.getElementById('statsSection').classList.contains('active')) {
            this.initCharts();
        }
    }

    bindEvents() {
        // Menu toggle
        document.getElementById('menuToggle').addEventListener('click', () => {
            document.querySelector('.sidebar').classList.toggle('active');
        });

        // Botão de notificações
document.getElementById('notificationBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    this.showNotificationsPanel();
});

        // Navegação
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const section = item.dataset.section;
                this.switchSection(section);
                
                document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
                item.classList.add('active');
                
                // Inicializa gráficos se for a seção de estatísticas
                if (section === 'stats') {
                    setTimeout(() => this.initCharts(), 100);
                }
            });
        });

        // Filtros
        document.querySelectorAll('.filter-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                this.currentFilter = tab.dataset.filter;
                document.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                
                if (this.currentFilter === 'favorites') {
                    this.renderFavorites();
                } else {
                    this.renderScripts();
                }
            });
        });

        // Views
        document.querySelectorAll('.view-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.currentView = btn.dataset.view;
                document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.renderScripts();
            });
        });

        // Botão novo script
        document.getElementById('quickAddBtn').addEventListener('click', () => {
            this.openScriptModal();
        });

        // Modal de script
        document.getElementById('closeModal').addEventListener('click', () => {
            this.closeScriptModal();
        });

        document.getElementById('cancelScriptBtn').addEventListener('click', () => {
            this.closeScriptModal();
        });

        document.getElementById('saveScriptBtn').addEventListener('click', () => {
            this.saveScript();
        });

        // Fechar modal ao clicar fora
        document.getElementById('scriptModal').addEventListener('click', (e) => {
            if (e.target === document.getElementById('scriptModal')) {
                this.closeScriptModal();
            }
        });

        // Tags
        document.getElementById('tagInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && e.target.value.trim()) {
                this.addTag(e.target.value.trim());
                e.target.value = '';
            }
        });

        // Editor toolbar
        document.querySelectorAll('.editor-toolbar button').forEach(btn => {
            btn.addEventListener('click', () => {
                this.formatText(btn.dataset.format);
            });
        });

        // Quick chat toggle
        document.getElementById('quickChatBtn').addEventListener('click', () => {
            this.switchSection('chat');
        });

        // Quick copy
        document.getElementById('quickCopyBtn').addEventListener('click', () => {
            const lastUsed = [...this.scripts, ...this.customScripts]
                .sort((a, b) => b.usageCount - a.usageCount)[0];
            
            if (lastUsed) {
                this.copyScript(lastUsed);
            }
        });

        // Quick note
        document.getElementById('quickNoteBtn').addEventListener('click', () => {
            this.openScriptModal();
        });

        // Quick stats
        document.getElementById('quickStatsBtn').addEventListener('click', () => {
            this.switchSection('stats');
            setTimeout(() => this.initCharts(), 100);
        });

        // Pausas
        document.getElementById('addPauseBtn').addEventListener('click', () => {
            this.addPause();
        });

        document.getElementById('enableNotifications').addEventListener('change', (e) => {
            this.notificationsEnabled = e.target.checked;
            localStorage.setItem('notificationsEnabled', this.notificationsEnabled);
        });

        document.getElementById('enableSound').addEventListener('change', (e) => {
            this.soundEnabled = e.target.checked;
            localStorage.setItem('soundEnabled', this.soundEnabled);
        });

        // Temas
        document.querySelectorAll('.apply-theme-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const theme = btn.dataset.theme;
                this.applyTheme(theme);
            });
        });

        // Histórico
        document.getElementById('clearHistoryBtn')?.addEventListener('click', () => {
            if (confirm('Tem certeza que deseja limpar todo o histórico?')) {
                this.history = [];
                localStorage.setItem('usageHistory', JSON.stringify(this.history));
                this.renderHistory();
                this.showNotification('Histórico limpo com sucesso!', 'success');
            }
        });

        // Fechar notificação de pausa
        document.getElementById('closePauseNotification')?.addEventListener('click', () => {
            document.getElementById('pauseNotification').classList.remove('active');
        });
    }

    switchSection(section) {
        document.querySelectorAll('.content-section').forEach(sec => {
            sec.classList.remove('active');
        });

        const sectionElement = document.getElementById(`${section}Section`);
        if (sectionElement) {
            sectionElement.classList.add('active');
            
            // Carrega conteúdo específico da seção
            switch(section) {
                case 'favorites':
                    this.renderFavorites();
                    break;
                case 'history':
                    this.renderHistory();
                    break;
                case 'pause':
                    this.renderPauses();
                    break;
                case 'stats':
                    setTimeout(() => this.initCharts(), 100);
                    break;
                case 'themes':
                    this.renderThemes();
                    break;
            }
        }
    }

    renderScripts() {
        const container = document.getElementById('scriptsContainer');
        const allScripts = [...this.scripts, ...this.customScripts];
        
        let filteredScripts = allScripts;
        
        switch (this.currentFilter) {
            case 'frequent':
                filteredScripts = allScripts
                    .filter(s => s.usageCount > 2)
                    .sort((a, b) => b.usageCount - a.usageCount);
                break;
            case 'favorites':
                filteredScripts = allScripts.filter(s => s.favorite);
                break;
            case 'custom':
                filteredScripts = this.customScripts;
                break;
        }

        container.innerHTML = '';

        if (filteredScripts.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-file-alt"></i>
                    <h3>Nenhum script encontrado</h3>
                    <p>${this.currentFilter === 'custom' ? 'Crie seu primeiro script personalizado!' : 'Tente alterar os filtros de busca'}</p>
                    ${this.currentFilter === 'custom' ? '<button class="btn-primary" id="createFirstScript">Criar Script</button>' : ''}
                </div>
            `;
            
            document.getElementById('createFirstScript')?.addEventListener('click', () => {
                this.openScriptModal();
            });
            return;
        }

        filteredScripts.forEach(script => {
            const scriptElement = this.createScriptCard(script);
            container.appendChild(scriptElement);
        });
    }

    createScriptCard(script) {
        const div = document.createElement('div');
        div.className = 'script-card';
        div.dataset.id = script.id;
        
        const preview = script.content.length > 150 
            ? script.content.substring(0, 150) + '...' 
            : script.content;
        
        div.innerHTML = `
            <div class="script-card-header">
                <div>
                    <div class="script-title">${this.escapeHtml(script.title)}</div>
                    <span class="script-category">${this.getCategoryLabel(script.category)}</span>
                </div>
                <button class="btn-icon favorite-btn" title="${script.favorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}">
                    <i class="fas ${script.favorite ? 'fa-star' : 'fa-star'}" style="color: ${script.favorite ? '#f59e0b' : 'var(--text-secondary)'}"></i>
                </button>
            </div>
            <div class="script-content">${this.escapeHtml(preview)}</div>
            <div class="script-actions">
                <button class="btn-icon copy-btn" title="Copiar script">
                    <i class="fas fa-copy"></i>
                </button>
                ${script.id.startsWith('custom-') ? `
                    <button class="btn-icon edit-btn" title="Editar script">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn-icon delete-btn" title="Excluir script">
                        <i class="fas fa-trash"></i>
                    </button>
                ` : ''}
                <button class="btn-primary use-btn">
                    <i class="fas fa-play"></i>
                    Usar
                </button>
            </div>
        `;

        // Adiciona eventos
        div.querySelector('.copy-btn').addEventListener('click', () => this.copyScript(script));
        div.querySelector('.use-btn').addEventListener('click', () => this.useScript(script));
        div.querySelector('.favorite-btn').addEventListener('click', () => this.toggleFavorite(script));
        
        if (script.id.startsWith('custom-')) {
            div.querySelector('.edit-btn').addEventListener('click', () => this.editScript(script));
            div.querySelector('.delete-btn').addEventListener('click', () => this.deleteScript(script));
        }

        return div;
    }

    getCategoryLabel(category) {
        const labels = {
            'geral': 'Geral',
            'cancelamento': 'Cancelamento',
            'protocolo': 'Protocolo',
            'dados': 'Dados',
            'problemas': 'Problemas',
            'informacao': 'Informação',
            'transferencia': 'Transferência',
            'outros': 'Outros'
        };
        return labels[category] || category;
    }

    copyScript(script) {
        navigator.clipboard.writeText(script.content).then(() => {
            this.showNotification(`"${script.title}" copiado!`, 'success');
            script.usageCount++;
            this.addToHistory(script, 'copy');
            this.saveUsageStats();
        }).catch(err => {
            this.showNotification('Erro ao copiar texto', 'error');
            console.error('Erro ao copiar:', err);
        });
    }

    useScript(script) {
        script.usageCount++;
        this.addToHistory(script, 'use');
        this.saveUsageStats();
        
        this.showNotification(`"${script.title}" preparado para uso!`, 'info');
        
        const card = document.querySelector(`[data-id="${script.id}"]`);
        if (card) {
            card.style.transform = 'scale(0.98)';
            setTimeout(() => {
                card.style.transform = '';
            }, 200);
        }
    }

    toggleFavorite(script) {
        script.favorite = !script.favorite;
        
        if (script.id.startsWith('custom-')) {
            this.saveCustomScripts();
        }
        
        this.renderScripts();
        this.showNotification(
            script.favorite 
                ? `"${script.title}" adicionado aos favoritos!` 
                : `"${script.title}" removido dos favoritos`,
            'info'
        );
    }

    openScriptModal(script = null) {
        this.selectedScript = script;
        const modal = document.getElementById('scriptModal');
        const titleInput = document.getElementById('scriptTitle');
        const categorySelect = document.getElementById('scriptCategory');
        const contentInput = document.getElementById('scriptContent');
        const tagsContainer = document.getElementById('tagsContainer');
        
        tagsContainer.querySelectorAll('.tag').forEach(tag => tag.remove());
        
        if (script) {
            document.getElementById('modalTitle').textContent = 'Editar Script';
            titleInput.value = script.title;
            categorySelect.value = script.category;
            contentInput.value = script.content;
            
            script.tags?.forEach(tag => this.addTag(tag));
        } else {
            document.getElementById('modalTitle').textContent = 'Novo Script';
            titleInput.value = '';
            categorySelect.value = 'geral';
            contentInput.value = '';
        }
        
        modal.classList.add('active');
        titleInput.focus();
    }

    closeScriptModal() {
        document.getElementById('scriptModal').classList.remove('active');
        this.selectedScript = null;
        
        document.getElementById('scriptTitle').value = '';
        document.getElementById('scriptCategory').value = 'geral';
        document.getElementById('scriptContent').value = '';
        
        document.querySelectorAll('#tagsContainer .tag').forEach(tag => tag.remove());
    }

    addTag(tagText) {
        const tagsContainer = document.getElementById('tagsContainer');
        const tagInput = document.getElementById('tagInput');
        
        const existingTags = Array.from(tagsContainer.querySelectorAll('.tag')).map(t => t.textContent.trim().replace('×', '').trim());
        if (existingTags.includes(tagText)) {
            this.showNotification('Tag já adicionada', 'warning');
            return;
        }
        
        const tagDiv = document.createElement('div');
        tagDiv.className = 'tag';
        tagDiv.innerHTML = `
            ${this.escapeHtml(tagText)}
            <button class="tag-remove">&times;</button>
        `;
        
        tagDiv.querySelector('.tag-remove').addEventListener('click', () => {
            tagDiv.remove();
        });
        
        tagsContainer.insertBefore(tagDiv, tagInput);
    }

    formatText(format) {
        const textarea = document.getElementById('scriptContent');
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selectedText = textarea.value.substring(start, end);
        
        let formattedText = '';
        
        switch (format) {
            case 'bold':
                formattedText = `**${selectedText}**`;
                break;
            case 'italic':
                formattedText = `*${selectedText}*`;
                break;
            case 'list':
                formattedText = `• ${selectedText}`;
                break;
            case 'emoji':
                formattedText = `${selectedText} 😊`;
                break;
        }
        
        if (formattedText) {
            textarea.value = textarea.value.substring(0, start) + formattedText + textarea.value.substring(end);
            textarea.focus();
            textarea.setSelectionRange(start + formattedText.length, start + formattedText.length);
        }
    }

    saveScript() {
        const title = document.getElementById('scriptTitle').value.trim();
        const category = document.getElementById('scriptCategory').value;
        const content = document.getElementById('scriptContent').value.trim();
        const tags = Array.from(document.querySelectorAll('#tagsContainer .tag')).map(tag => 
            tag.textContent.trim().replace('×', '').trim()
        );
        
        if (!title || !content) {
            this.showNotification('Preencha o título e conteúdo do script', 'error');
            return;
        }
        
        if (this.selectedScript) {
            this.selectedScript.title = title;
            this.selectedScript.category = category;
            this.selectedScript.content = content;
            this.selectedScript.tags = tags;
            this.selectedScript.updatedAt = new Date().toISOString();
            
            this.showNotification('Script atualizado com sucesso!', 'success');
        } else {
            const newScript = {
                id: `custom-${Date.now()}`,
                title,
                category,
                content,
                tags,
                usageCount: 0,
                favorite: false,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };
            
            this.customScripts.unshift(newScript);
            this.showNotification('Script criado com sucesso!', 'success');
        }
        
        this.saveCustomScripts();
        this.closeScriptModal();
        this.renderScripts();
    }

    editScript(script) {
        this.openScriptModal(script);
    }

    deleteScript(script) {
        if (confirm(`Tem certeza que deseja excluir o script "${script.title}"?`)) {
            const index = this.customScripts.findIndex(s => s.id === script.id);
            if (index > -1) {
                this.customScripts.splice(index, 1);
                this.saveCustomScripts();
                this.renderScripts();
                this.showNotification('Script excluído com sucesso!', 'success');
            }
        }
    }

    setupSearch() {
        const searchInput = document.getElementById('searchInput');
        const searchHistory = document.getElementById('searchHistoryDropdown');
        
        searchInput.addEventListener('input', () => {
            const query = searchInput.value.toLowerCase().trim();
            if (query.length > 1) {
                this.searchScripts(query);
            } else if (query.length === 0) {
                this.renderScripts();
            }
        });
        
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter' && searchInput.value.trim()) {
                this.addToSearchHistory(searchInput.value.trim());
                this.searchScripts(searchInput.value.trim());
            }
        });
        
        searchInput.addEventListener('focus', () => {
            this.showSearchHistory();
        });
        
        searchInput.addEventListener('blur', () => {
            setTimeout(() => {
                searchHistory.classList.remove('active');
            }, 200);
        });
    }

    searchScripts(query) {
        const allScripts = [...this.scripts, ...this.customScripts];
        const filteredScripts = allScripts.filter(script => 
            script.title.toLowerCase().includes(query) ||
            script.content.toLowerCase().includes(query) ||
            script.tags?.some(tag => tag.toLowerCase().includes(query)) ||
            this.getCategoryLabel(script.category).toLowerCase().includes(query)
        );
        
        const container = document.getElementById('scriptsContainer');
        container.innerHTML = '';
        
        if (filteredScripts.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-search"></i>
                    <h3>Nenhum resultado encontrado</h3>
                    <p>Tente outros termos de busca</p>
                </div>
            `;
            return;
        }
        
        filteredScripts.forEach(script => {
            const scriptElement = this.createScriptCard(script);
            container.appendChild(scriptElement);
        });
    }

    addToSearchHistory(term) {
        this.searchHistory = this.searchHistory.filter(t => t !== term);
        this.searchHistory.unshift(term);
        this.searchHistory = this.searchHistory.slice(0, 10);
        localStorage.setItem('searchHistory', JSON.stringify(this.searchHistory));
    }

    showSearchHistory() {
        const searchHistory = document.getElementById('searchHistoryDropdown');
        
        if (this.searchHistory.length === 0) {
            searchHistory.innerHTML = '<div class="history-empty">Nenhuma busca recente</div>';
        } else {
            searchHistory.innerHTML = this.searchHistory.map(term => 
                `<div class="history-item">${this.escapeHtml(term)}</div>`
            ).join('');
            
            searchHistory.querySelectorAll('.history-item').forEach(item => {
                item.addEventListener('click', () => {
                    document.getElementById('searchInput').value = item.textContent;
                    this.searchScripts(item.textContent);
                    searchHistory.classList.remove('active');
                });
            });
        }
        
        searchHistory.classList.add('active');
    }

    setupQuickActions() {
        // Já configurado no bindEvents
    }

    // PAUSAS
    loadPauses() {
        document.getElementById('enableNotifications').checked = this.notificationsEnabled;
        document.getElementById('enableSound').checked = this.soundEnabled;
        this.renderPauses();
    }

    addPause() {
        const timeInput = document.getElementById('pauseTimeInput');
        const time = timeInput.value;
        
        if (!time) {
            this.showNotification('Selecione um horário', 'error');
            return;
        }
        
        if (this.pauseTimes.includes(time)) {
            this.showNotification('Esta pausa já está programada', 'warning');
            return;
        }
        
        this.pauseTimes.push(time);
        this.pauseTimes.sort();
        localStorage.setItem('pauseTimes', JSON.stringify(this.pauseTimes));
        
        timeInput.value = '';
        this.renderPauses();
        this.showNotification('Pausa programada com sucesso!', 'success');
    }

    removePause(time) {
        this.pauseTimes = this.pauseTimes.filter(t => t !== time);
        localStorage.setItem('pauseTimes', JSON.stringify(this.pauseTimes));
        this.renderPauses();
        this.showNotification('Pausa removida', 'info');
    }

    renderPauses() {
        const container = document.getElementById('pausesList');
        const todayPauses = document.getElementById('todayPauses');
        const totalPauses = document.getElementById('totalPauses');
        const nextPause = document.getElementById('nextPause');
        
        if (this.pauseTimes.length === 0) {
            container.innerHTML = '<div class="empty-state">Nenhuma pausa programada</div>';
            todayPauses.textContent = '0';
            totalPauses.textContent = '0';
            nextPause.textContent = '--:--';
            return;
        }
        
        container.innerHTML = '';
        this.pauseTimes.forEach(time => {
            const div = document.createElement('div');
            div.className = 'pause-item';
            div.innerHTML = `
                <span class="pause-time">${time}</span>
                <div class="pause-actions">
                    <button class="btn-icon remove-pause-btn" data-time="${time}" title="Remover pausa">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;
            
            div.querySelector('.remove-pause-btn').addEventListener('click', () => {
                this.removePause(time);
            });
            
            container.appendChild(div);
        });
        
        // Estatísticas
        const now = new Date();
        const currentTime = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
        
        const todayCount = this.pauseTimes.filter(time => {
            const [hours, minutes] = time.split(':').map(Number);
            const pauseTime = hours * 60 + minutes;
            const currentTimeInMinutes = now.getHours() * 60 + now.getMinutes();
            return pauseTime > currentTimeInMinutes;
        }).length;
        
        todayPauses.textContent = todayCount;
        totalPauses.textContent = this.pauseTimes.length;
        
        const nextPauseTime = this.pauseTimes.find(time => time > currentTime);
        nextPause.textContent = nextPauseTime || '--:--';
    }

    startPauseChecker() {
        if (this.pauseCheckInterval) {
            clearInterval(this.pauseCheckInterval);
        }
        
        this.pauseCheckInterval = setInterval(() => {
            this.checkPauses();
        }, 60000); // Verifica a cada minuto
        
        this.checkPauses(); // Verifica imediatamente
    }

    checkPauses() {
        if (!this.notificationsEnabled || this.pauseNotificationShown) return;
        
        const now = new Date();
        const currentTime = now.getHours().toString().padStart(2, '0') + ':' + now.getMinutes().toString().padStart(2, '0');
        
        for (const pauseTime of this.pauseTimes) {
            const [hours, minutes] = pauseTime.split(':').map(Number);
            const pauseTimeInMinutes = hours * 60 + minutes;
            const currentTimeInMinutes = now.getHours() * 60 + now.getMinutes();
            
            // Notifica 5 minutos antes
            if (pauseTimeInMinutes - currentTimeInMinutes === 5) {
                this.showPauseNotification(pauseTime);
                this.pauseNotificationShown = true;
                
                // Reseta após 10 minutos
                setTimeout(() => {
                    this.pauseNotificationShown = false;
                }, 600000);
                
                break;
            }
        }
    }

showPauseNotification(pauseTime) {
    // Notificação no sistema
    const notification = this.createNotification(
        '⏰ Hora da Pausa!',
        `Sua pausa programada para ${pauseTime} começará em 5 minutos`,
        'pause'
    );
    
    // Mostra o painel de notificação visual
    const visualNotification = document.getElementById('pauseNotification');
    if (visualNotification) {
        visualNotification.classList.add('active');
        
        // Fecha automaticamente após 30 segundos
        setTimeout(() => {
            visualNotification.classList.remove('active');
        }, 30000);
    }
    
    this.pauseNotificationShown = true;
    
    // Reseta após 10 minutos
    setTimeout(() => {
        this.pauseNotificationShown = false;
    }, 600000);
}

showNotification(message, type = 'info') {
    // Cria notificação no sistema
    const title = type === 'success' ? '✅ Sucesso!' :
                  type === 'error' ? '❌ Erro!' :
                  type === 'warning' ? '⚠️ Atenção!' : '💡 Informação';
    
    this.createNotification(title, message, type);
    
    // Toast notification (mantém o antigo também)
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    const icons = {
        success: 'fas fa-check-circle',
        error: 'fas fa-exclamation-circle',
        warning: 'fas fa-exclamation-triangle',
        info: 'fas fa-info-circle'
    };
    
    toast.innerHTML = `
        <i class="toast-icon ${icons[type]}"></i>
        <div class="toast-message">${message}</div>
        <button class="toast-close">&times;</button>
    `;
    
    toast.querySelector('.toast-close').addEventListener('click', () => {
        toast.remove();
    });
    
    container.appendChild(toast);
    
    setTimeout(() => {
        if (toast.parentNode) {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 300);
        }
    }, 5000);
}

    // FAVORITOS
    renderFavorites() {
        const container = document.getElementById('favoritesContainer');
        const allScripts = [...this.scripts, ...this.customScripts];
        const favorites = allScripts.filter(s => s.favorite);
        
        container.innerHTML = '';
        
        if (favorites.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-star"></i>
                    <h3>Nenhum favorito</h3>
                    <p>Adicione scripts aos favoritos clicando no ícone de estrela</p>
                </div>
            `;
            return;
        }
        
        favorites.forEach(script => {
            const scriptElement = this.createScriptCard(script);
            container.appendChild(scriptElement);
        });
    }

    // HISTÓRICO
    addToHistory(script, action) {
        this.history.unshift({
            scriptId: script.id,
            scriptTitle: script.title,
            action: action,
            timestamp: new Date().toISOString()
        });
        
        // Mantém apenas os últimos 100 registros
        if (this.history.length > 100) {
            this.history.pop();
        }
        
        localStorage.setItem('usageHistory', JSON.stringify(this.history));
    }

    renderHistory() {
        const container = document.getElementById('historyContainer');
        
        if (this.history.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-history"></i>
                    <h3>Nenhum histórico</h3>
                    <p>Seu histórico de uso aparecerá aqui</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = '';
        this.history.forEach(item => {
            const div = document.createElement('div');
            div.className = 'history-item';
            
            const icon = item.action === 'copy' ? 'fa-copy' : 'fa-play';
            const actionText = item.action === 'copy' ? 'Copiado' : 'Usado';
            const time = new Date(item.timestamp).toLocaleTimeString('pt-BR', { 
                hour: '2-digit', 
                minute: '2-digit' 
            });
            
            div.innerHTML = `
                <div class="history-icon">
                    <i class="fas ${icon}"></i>
                </div>
                <div class="history-info">
                    <div class="history-title">${this.escapeHtml(item.scriptTitle)}</div>
                    <div class="history-time">${actionText} às ${time}</div>
                </div>
            `;
            
            container.appendChild(div);
        });
    }

    // ESTATÍSTICAS
    initCharts() {
        const ctx = document.getElementById('usageChart');
        if (!ctx) return;
        
        const allScripts = [...this.scripts, ...this.customScripts];
        const categories = ['geral', 'cancelamento', 'protocolo', 'dados', 'problemas', 'informacao', 'transferencia', 'outros'];
        
        const usageByCategory = categories.map(category => {
            const scriptsInCategory = allScripts.filter(s => s.category === category);
            return scriptsInCategory.reduce((sum, script) => sum + script.usageCount, 0);
        });
        
        // Destruir gráfico existente
        if (window.usageChart instanceof Chart) {
            window.usageChart.destroy();
        }
        
        window.usageChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['Geral', 'Cancelamento', 'Protocolo', 'Dados', 'Problemas', 'Informação', 'Transferência', 'Outros'],
                datasets: [{
                    label: 'Uso por Categoria',
                    data: usageByCategory,
                    backgroundColor: 'rgba(99, 102, 241, 0.5)',
                    borderColor: 'rgb(99, 102, 241)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            stepSize: 1
                        }
                    }
                }
            }
        });
        
        // Top favoritos
        const topFavoritesList = document.getElementById('topFavoritesList');
        const topFavorites = allScripts
            .filter(s => s.favorite)
            .sort((a, b) => b.usageCount - a.usageCount)
            .slice(0, 5);
        
        if (topFavorites.length === 0) {
            topFavoritesList.innerHTML = '<div class="empty-state">Nenhum favorito</div>';
        } else {
            topFavoritesList.innerHTML = topFavorites.map((script, index) => `
                <div class="top-item">
                    <div class="top-rank">${index + 1}</div>
                    <div class="top-title">${this.escapeHtml(script.title)}</div>
                    <div class="top-count">${script.usageCount} usos</div>
                </div>
            `).join('');
        }
        
        // Métricas gerais
        const metricsGrid = document.getElementById('metricsGrid');
        const totalUses = allScripts.reduce((sum, script) => sum + script.usageCount, 0);
        const favoriteCount = allScripts.filter(s => s.favorite).length;
        const customCount = this.customScripts.length;
        const today = new Date().toLocaleDateString('pt-BR');
        const todayUses = this.history.filter(h => 
            new Date(h.timestamp).toLocaleDateString('pt-BR') === today
        ).length;
        
        metricsGrid.innerHTML = `
            <div class="metric-item">
                <div class="metric-value">${totalUses}</div>
                <div class="metric-label">Total de Usos</div>
            </div>
            <div class="metric-item">
                <div class="metric-value">${todayUses}</div>
                <div class="metric-label">Usos Hoje</div>
            </div>
            <div class="metric-item">
                <div class="metric-value">${favoriteCount}</div>
                <div class="metric-label">Favoritos</div>
            </div>
            <div class="metric-item">
                <div class="metric-value">${customCount}</div>
                <div class="metric-label">Personalizados</div>
            </div>
        `;
    }

    // TEMAS
    applyTheme(theme) {
        this.currentTheme = theme;
        localStorage.setItem('theme', theme);
        
        document.body.className = `theme-${theme}`;
        
        // Atualiza botões de tema
        document.querySelectorAll('.theme-card').forEach(card => {
            card.classList.remove('active');
            const btn = card.querySelector('.apply-theme-btn');
            if (card.dataset.theme === theme) {
                card.classList.add('active');
                btn.innerHTML = '<i class="fas fa-check"></i> Ativo';
                btn.classList.add('active');
            } else {
                btn.innerHTML = 'Aplicar';
                btn.classList.remove('active');
            }
        });
        
        this.showNotification(`Tema ${theme} aplicado!`, 'success');
    }

    renderThemes() {
        // Já renderizado no HTML, apenas marca o ativo
        document.querySelectorAll('.theme-card').forEach(card => {
            if (card.dataset.theme === this.currentTheme) {
                card.classList.add('active');
                const btn = card.querySelector('.apply-theme-btn');
                btn.innerHTML = '<i class="fas fa-check"></i> Ativo';
                btn.classList.add('active');
            }
        });
    }

    // UTILIDADES
    showNotification(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icons = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            warning: 'fas fa-exclamation-triangle',
            info: 'fas fa-info-circle'
        };
        
        toast.innerHTML = `
            <i class="toast-icon ${icons[type]}"></i>
            <div class="toast-message">${message}</div>
            <button class="toast-close">&times;</button>
        `;
        
        toast.querySelector('.toast-close').addEventListener('click', () => {
            toast.remove();
        });
        
        container.appendChild(toast);
        
        setTimeout(() => {
            if (toast.parentNode) {
                toast.style.opacity = '0';
                setTimeout(() => toast.remove(), 300);
            }
        }, 5000);
    }

    saveUsageStats() {
        // Atualiza estatísticas no localStorage
        const stats = {
            scripts: this.scripts,
            lastUpdated: new Date().toISOString()
        };
        localStorage.setItem('scriptStats', JSON.stringify(stats));
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Inicializa a aplicação
document.addEventListener('DOMContentLoaded', () => {
    window.app = new AtendimentoDiamante();
});