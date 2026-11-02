/**
 * =========================================================================
 * SMARTCOOKIA 2.0 - CHEF ASISTENTE IA (GROK / XAI)
 * =========================================================================
 * Botón circular flotante con avatar de chef minimalista que despliega
 * por el panel izquierdo un chat inteligente para navegación y consultas
 * culinarias y de la plataforma (IDO, recetas, despensa, etc.).
 * =========================================================================
 */

const ChefAssistant = {
  isOpen: false,
  isTyping: false,
  apiKey: '',
  sessionKey: 'smartcookia_chef_session_chat',
  apiKeyStorageKey: 'smartcookia_grok_api_key',

  // Avatar SVG minimalista: Silueta sin rasgos faciales con gorro de chef clásico
  chefAvatarSvg: `
    <svg class="chef-avatar-svg" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="50" cy="50" r="48" fill="#1C1917" stroke="#C59B27" stroke-width="2.5"/>
      <path d="M28 88 C28 76, 40 73, 50 73 C60 73, 72 76, 72 88" fill="#FDFBF7" stroke="#E2D7C8" stroke-width="1.5"/>
      <path d="M44 73 L50 82 L56 73" fill="#C59B27"/>
      <!-- Cabeza sin rasgos faciales (silueta limpia y minimalista) -->
      <ellipse cx="50" cy="62" rx="14" ry="16" fill="#F5EFE6"/>
      <!-- Gorro de chef clásico (Toque Blanche con pliegues) -->
      <path d="M35 48 H65 V55 C65 55.5, 64.5 56, 64 56 H36 C35.5 56, 35 55.5, 35 55 Z" fill="#FDFBF7" stroke="#D8C7B5" stroke-width="1.5"/>
      <line x1="36" y1="52" x2="64" y2="52" stroke="#E5DACD" stroke-width="1"/>
      <path d="M35 48 C30 45, 26 38, 30 30 C33 24, 40 25, 42 27 C44 20, 56 20, 58 27 C60 25, 67 24, 70 30 C74 38, 70 45, 65 48 Z" 
            fill="#FFFFFF" stroke="#D8C7B5" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M43 27 C45 35, 46 43, 46 48" stroke="#E8DFD5" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M57 27 C55 35, 54 43, 54 48" stroke="#E8DFD5" stroke-width="1.2" stroke-linecap="round"/>
    </svg>
  `,

  init() {
    this.apiKey = sessionStorage.getItem(this.apiKeyStorageKey) || 
                  localStorage.getItem(this.apiKeyStorageKey) || 
                  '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';
    this.renderWidget();
    this.bindEvents();
    this.loadSessionHistory();
  },

  renderWidget() {
    if (document.getElementById('chef-ai-container')) return;

    const container = document.createElement('div');
    container.id = 'chef-ai-container';
    container.className = 'chef-ai-root';

    container.innerHTML = `
      <!-- Telón de fondo (Backdrop) -->
      <div class="chef-ai-backdrop" id="chef-ai-backdrop" aria-hidden="true"></div>

      <!-- Botón Flotante Circular Desplegable (Inferior Izquierdo) -->
      <button class="chef-floating-btn" id="chef-floating-btn" type="button" 
              title="Abrir Chef Asistente IA (Grok)" aria-label="Abrir Chef Asistente IA">
        <div class="chef-avatar-wrapper">
          ${this.chefAvatarSvg}
          <span class="chef-online-pulse" title="En línea"></span>
        </div>
        <span class="chef-floating-tooltip">Chef IA &bull; Grok</span>
      </button>

      <!-- Panel Desplegable Lateral Derecho (Chat Drawer) -->
      <aside class="chef-chat-drawer" id="chef-chat-drawer" role="dialog" aria-label="Chat con Chef IA">
        
        <!-- Header del Asistente -->
        <header class="chef-drawer-header">
          <div class="chef-drawer-brand">
            <div class="chef-avatar-mini">
              ${this.chefAvatarSvg}
            </div>
            <div class="chef-drawer-titles">
              <div class="chef-title-row">
                <strong class="chef-brand-name">Chef IA</strong>
                <span class="chef-model-badge">Grok xAI</span>
              </div>
              <span class="chef-brand-status">Asistente Culinario &bull; En línea</span>
            </div>
          </div>

          <div class="chef-drawer-actions">
            <button class="btn-chef-icon" id="btn-chef-key-toggle" title="Configurar Clave API de Grok" aria-label="Configurar API Key">
              ⚙️
            </button>
            <button class="btn-chef-icon" id="btn-chef-clear-chat" title="Limpiar conversación de sesión" aria-label="Limpiar chat">
              ↺
            </button>
            <button class="btn-chef-icon btn-chef-close" id="btn-chef-close" title="Cerrar panel" aria-label="Cerrar">
              &times;
            </button>
          </div>
        </header>

        <!-- Barra de Configuración de Clave API (Desplegable) -->
        <div class="chef-key-config-box" id="chef-key-config-box" style="display: none;">
          <div class="chef-key-inner">
            <label for="chef-key-input" class="chef-key-label">API Key de Grok (xAI):</label>
            <div class="chef-key-input-row">
              <input type="password" id="chef-key-input" class="chef-key-field" 
                     placeholder="xai-..." value="${this.apiKey}">
              <button type="button" class="btn-chef-save-key" id="btn-chef-save-key">Guardar</button>
            </div>
            <p class="chef-key-hint">Tu clave se mantiene en tu sesión para consultar el modelo Grok en vivo.</p>
          </div>
        </div>

        <!-- Contenedor Principal de Mensajes (Scrollable) -->
        <div class="chef-messages-body" id="chef-messages-body">
          
          <!-- Mensaje Inicial de Bienvenida -->
          <div class="chef-msg-item chef-msg-agent">
            <div class="chef-msg-avatar">
              ${this.chefAvatarSvg}
            </div>
            <div class="chef-msg-bubble">
              <p>¡Hola! Soy tu <strong>Chef Asistente</strong> en SmartcookIA, potenciado con la inteligencia de <strong>Grok</strong>.</p>
              <p>Puedo ayudarte a navegar por la plataforma, explicarte cómo funciona el cálculo del <strong>IDO</strong>, guiarte con tu despensa o resolver dudas culinarias.</p>
            </div>
          </div>

          <!-- Píldoras de Preguntas Frecuentes Rápidas -->
          <div class="chef-quick-prompts-wrap" id="chef-quick-prompts">
            <span class="chef-prompts-label">Preguntas frecuentes:</span>
            <div class="chef-prompts-grid">
              <button type="button" class="chef-prompt-chip" data-query="¿Qué es el IDO y cómo se calcula?">
                ⚡ ¿Qué es el IDO y cómo se calcula?
              </button>
              <button type="button" class="chef-prompt-chip" data-query="¿Cuáles son las diferencias entre la cocina en español y la internacional?">
                🌐 Español vs. Internacional
              </button>
              <button type="button" class="chef-prompt-chip" data-query="¿Cómo buscar y seleccionar ingredientes en mi despensa?">
                🥬 ¿Cómo usar Mi Despensa?
              </button>
              <button type="button" class="chef-prompt-chip" data-query="¿Cómo filtrar recetas 100% listas para cocinar?">
                🎯 Recetas 100% listas
              </button>
            </div>
          </div>

        </div>

        <!-- Indicador de Escribiendo (Typing) -->
        <div class="chef-typing-indicator" id="chef-typing-indicator" style="display: none;">
          <div class="chef-typing-dots">
            <span></span><span></span><span></span>
          </div>
          <span class="chef-typing-text">Chef IA está pensando...</span>
        </div>

        <!-- Input Bar de Envío -->
        <footer class="chef-drawer-footer">
          <form class="chef-input-form" id="chef-input-form" onsubmit="return false;">
            <input type="text" id="chef-user-input" class="chef-text-input" 
                   placeholder="Pregúntame sobre el IDO, recetas o despensa..." 
                   autocomplete="off" maxlength="400">
            <button type="submit" class="btn-chef-send" id="btn-chef-send" aria-label="Enviar mensaje">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"></line>
                <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
              </svg>
            </button>
          </form>
          <div class="chef-disclaimer-note">
            Chef IA responde exclusivamente dudas culinarias y de navegación de SmartcookIA.
          </div>
        </footer>

      </aside>
    `;

    document.body.appendChild(container);
  },

  bindEvents() {
    const floatBtn = document.getElementById('chef-floating-btn');
    const closeBtn = document.getElementById('btn-chef-close');
    const backdrop = document.getElementById('chef-ai-backdrop');
    const form = document.getElementById('chef-input-form');
    const input = document.getElementById('chef-user-input');
    const keyToggle = document.getElementById('btn-chef-key-toggle');
    const keyBox = document.getElementById('chef-key-config-box');
    const saveKeyBtn = document.getElementById('btn-chef-save-key');
    const keyInput = document.getElementById('chef-key-input');
    const clearBtn = document.getElementById('btn-chef-clear-chat');
    const quickPrompts = document.getElementById('chef-quick-prompts');

    if (floatBtn) {
      floatBtn.addEventListener('click', () => this.toggleDrawer());
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.closeDrawer());
    }

    if (backdrop) {
      backdrop.addEventListener('click', () => this.closeDrawer());
    }

    // Toggle de configuración de clave
    if (keyToggle && keyBox) {
      keyToggle.addEventListener('click', () => {
        const isHidden = keyBox.style.display === 'none';
        keyBox.style.display = isHidden ? 'block' : 'none';
        if (isHidden && keyInput) keyInput.focus();
      });
    }

    // Guardar clave API
    if (saveKeyBtn && keyInput) {
      saveKeyBtn.addEventListener('click', () => {
        const val = keyInput.value.trim();
        this.apiKey = val;
        sessionStorage.setItem(this.apiKeyStorageKey, val);
        localStorage.setItem(this.apiKeyStorageKey, val);
        if (keyBox) keyBox.style.display = 'none';

        // Notificar en el chat
        this.appendMessage('agent', val ? '✅ Clave API de Grok guardada para esta sesión. ¡Modelo en vivo listo!' : 'ℹ️ Clave eliminada. El asistente operará con su base de conocimiento local.');
        
        // También notificar al backend si hay clave
        if (val) {
          fetch('/api/ai/config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ apiKey: val })
          }).catch(() => {});
        }
      });
    }

    // Limpiar conversación de sesión
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        if (confirm('¿Deseas reiniciar la conversación de esta sesión?')) {
          sessionStorage.removeItem(this.sessionKey);
          const body = document.getElementById('chef-messages-body');
          if (body) {
            // Restaurar solo el mensaje inicial
            body.innerHTML = `
              <div class="chef-msg-item chef-msg-agent">
                <div class="chef-msg-avatar">${this.chefAvatarSvg}</div>
                <div class="chef-msg-bubble">
                  <p>¡Conversación reiniciada! ¿En qué puedo orientarte hoy sobre recetas, ingredientes o el IDO?</p>
                </div>
              </div>
            `;
          }
        }
      });
    }

    // Envío de formulario
    if (form && input) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = input.value.trim();
        if (text) {
          input.value = '';
          this.sendMessage(text);
        }
      });
    }

    // Clic en chips de preguntas rápidas
    if (quickPrompts) {
      quickPrompts.addEventListener('click', (e) => {
        const chip = e.target.closest('.chef-prompt-chip');
        if (chip) {
          const query = chip.getAttribute('data-query');
          if (query) {
            this.sendMessage(query);
          }
        }
      });
    }

    // Cerrar con tecla Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) {
        this.closeDrawer();
      }
    });
  },

  toggleDrawer() {
    if (this.isOpen) {
      this.closeDrawer();
    } else {
      this.openDrawer();
    }
  },

  openDrawer() {
    this.isOpen = true;
    const drawer = document.getElementById('chef-chat-drawer');
    const backdrop = document.getElementById('chef-ai-backdrop');
    const floatBtn = document.getElementById('chef-floating-btn');
    const input = document.getElementById('chef-user-input');

    if (drawer) drawer.classList.add('open');
    if (backdrop) backdrop.classList.add('open');
    if (floatBtn) floatBtn.classList.add('active');

    setTimeout(() => {
      if (input) input.focus();
      this.scrollToBottom();
    }, 250);
  },

  closeDrawer() {
    this.isOpen = false;
    const drawer = document.getElementById('chef-chat-drawer');
    const backdrop = document.getElementById('chef-ai-backdrop');
    const floatBtn = document.getElementById('chef-floating-btn');

    if (drawer) drawer.classList.remove('open');
    if (backdrop) backdrop.classList.remove('open');
    if (floatBtn) floatBtn.classList.remove('active');
  },

  async sendMessage(userText) {
    if (this.isTyping || !userText.trim()) return;

    // 1. Mostrar mensaje del usuario
    this.appendMessage('user', userText);

    // Ocultar chips de preguntas frecuentes si están visibles
    const quickPrompts = document.getElementById('chef-quick-prompts');
    if (quickPrompts) quickPrompts.style.display = 'none';

    // 2. Activar indicador de pensamiento
    this.setTyping(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          apiKey: this.apiKey || ''
        })
      });

      const data = await res.json();
      this.setTyping(false);

      if (data && data.reply) {
        this.appendMessage('agent', data.reply);
      } else if (data && data.error) {
        this.appendMessage('agent', `⚠️ ${data.error}`);
      } else {
        this.appendMessage('agent', 'No pude procesar tu solicitud en este momento. Por favor intenta nuevamente.');
      }

    } catch (err) {
      this.setTyping(false);
      this.appendMessage('agent', 'Hubo un error de conexión con el servicio de IA. Verifica tu conexión o intenta en unos instantes.');
    }
  },

  setTyping(isTyping) {
    this.isTyping = isTyping;
    const indicator = document.getElementById('chef-typing-indicator');
    if (indicator) {
      indicator.style.display = isTyping ? 'flex' : 'none';
      if (isTyping) this.scrollToBottom();
    }
  },

  appendMessage(role, text) {
    const body = document.getElementById('chef-messages-body');
    if (!body) return;

    const msgDiv = document.createElement('div');
    msgDiv.className = `chef-msg-item chef-msg-${role}`;

    const formattedText = this.formatMessageText(text);

    if (role === 'agent') {
      msgDiv.innerHTML = `
        <div class="chef-msg-avatar">${this.chefAvatarSvg}</div>
        <div class="chef-msg-bubble">${formattedText}</div>
      `;
    } else {
      msgDiv.innerHTML = `
        <div class="chef-msg-bubble">${formattedText}</div>
      `;
    }

    body.appendChild(msgDiv);
    this.scrollToBottom();
    this.saveSessionMessage(role, text);
  },

  formatMessageText(text) {
    if (!text) return '';
    // Escapar etiquetas HTML para seguridad
    let safe = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    // Negrita **texto**
    safe = safe.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Cursiva *texto*
    safe = safe.replace(/\*(.*?)\*/g, '<em>$1</em>');

    // Viñetas • o -
    safe = safe.replace(/^[•\-]\s+(.*)$/gm, '<li>$1</li>');
    safe = safe.replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>');

    // Saltos de línea
    safe = safe.replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>');
    return `<p>${safe}</p>`;
  },

  scrollToBottom() {
    const body = document.getElementById('chef-messages-body');
    if (body) {
      body.scrollTop = body.scrollHeight;
    }
  },

  saveSessionMessage(role, content) {
    try {
      const stored = sessionStorage.getItem(this.sessionKey);
      const list = stored ? JSON.parse(stored) : [];
      list.push({ role, content, time: Date.now() });
      sessionStorage.setItem(this.sessionKey, JSON.stringify(list));
    } catch (e) {}
  },

  loadSessionHistory() {
    try {
      const stored = sessionStorage.getItem(this.sessionKey);
      if (!stored) return;
      const list = JSON.parse(stored);
      if (Array.isArray(list) && list.length > 0) {
        // Ocultar chips ya que hay historial activo
        const quickPrompts = document.getElementById('chef-quick-prompts');
        if (quickPrompts) quickPrompts.style.display = 'none';

        list.forEach(msg => {
          if (msg.role && msg.content) {
            const body = document.getElementById('chef-messages-body');
            if (body) {
              const msgDiv = document.createElement('div');
              msgDiv.className = `chef-msg-item chef-msg-${msg.role}`;
              const formattedText = this.formatMessageText(msg.content);
              if (msg.role === 'agent') {
                msgDiv.innerHTML = `
                  <div class="chef-msg-avatar">${this.chefAvatarSvg}</div>
                  <div class="chef-msg-bubble">${formattedText}</div>
                `;
              } else {
                msgDiv.innerHTML = `<div class="chef-msg-bubble">${formattedText}</div>`;
              }
              body.appendChild(msgDiv);
            }
          }
        });
        this.scrollToBottom();
      }
    } catch (e) {}
  }
};

// Autoinicialización cuando el DOM esté listo
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => ChefAssistant.init());
} else {
  ChefAssistant.init();
}

