/**
 * SMARTCOOKIA - MÓDULO DE AUTENTICACIÓN Y CRIPTOGRAFÍA
 */

const AuthModule = {
  currentUser: null,
  token: localStorage.getItem('smartcook_token') || null,

  init() {
    this.bindEvents();
    this.checkSession();
  },

  bindEvents() {
    const modal = document.getElementById('auth-modal');
    const btnOpen = document.getElementById('btn-open-auth');
    const btnClose = document.getElementById('btn-close-auth');
    const tabLogin = document.getElementById('tab-login');
    const tabRegister = document.getElementById('tab-register');
    const authForm = document.getElementById('auth-form');
    const passInput = document.getElementById('auth-password');
    const btnQuickDemo = document.getElementById('btn-quick-demo-login');
    const btnLogout = document.getElementById('btn-logout');

    let currentMode = 'login'; // 'login' | 'register'

    btnOpen.addEventListener('click', () => {
      modal.classList.add('open');
    });

    btnClose.addEventListener('click', () => {
      modal.classList.remove('open');
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('open');
    });

    tabLogin.addEventListener('click', () => {
      currentMode = 'login';
      tabLogin.classList.add('active');
      tabRegister.classList.remove('active');
      document.getElementById('group-email').style.display = 'none';
      document.getElementById('btn-auth-submit').textContent = 'Entrar a SmartcookIA';
    });

    tabRegister.addEventListener('click', () => {
      currentMode = 'register';
      tabRegister.classList.add('active');
      tabLogin.classList.remove('active');
      document.getElementById('group-email').style.display = 'block';
      document.getElementById('btn-auth-submit').textContent = 'Crear Cuenta y Entrar';
    });

    // Visualizador de Hash SHA-256 en tiempo real mientras el usuario tipea
    passInput.addEventListener('input', async () => {
      const val = passInput.value;
      if (!val) {
        document.getElementById('live-hash-preview').textContent = 'Ingresa tu contraseña para visualizar el hash generado...';
        return;
      }
      const hash = await this.sha256(val);
      document.getElementById('live-hash-preview').textContent = `SHA-256: ${hash}`;
    });

    // Submit del formulario
    authForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('auth-username').value.trim();
      const email = document.getElementById('auth-email').value.trim();
      const password = passInput.value;

      if (!username || !password) {
        AppModule.showToast('Por favor completa todos los campos requeridos', 'warning');
        return;
      }

      if (currentMode === 'register') {
        await this.register(username, email, password);
      } else {
        await this.login(username, password);
      }
    });

    btnQuickDemo.addEventListener('click', async () => {
      document.getElementById('auth-username').value = 'chef_demo';
      passInput.value = 'cook1234';
      passInput.dispatchEvent(new Event('input'));
      await this.login('chef_demo', 'cook1234');
    });

    btnLogout.addEventListener('click', () => {
      this.logout();
    });
  },

  async sha256(message) {
    const msgBuffer = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  },

  async login(username, password) {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        AppModule.showToast(data.error || 'Credenciales inválidas', 'error');
        return;
      }

      this.token = data.token;
      this.currentUser = {
        username: data.username,
        email: data.email,
        savedExisting: data.savedExistingIngredients || [],
        savedPotential: data.savedPotentialIngredients || []
      };

      localStorage.setItem('smartcook_token', this.token);
      localStorage.setItem('smartcook_user', JSON.stringify(this.currentUser));

      this.updateUiLoggedIn();
      document.getElementById('auth-modal').classList.remove('open');
      AppModule.showToast(`¡Bienvenido de nuevo, ${data.username}! 👨‍🍳`, 'success');

      // Si el usuario tenía ingredientes guardados, cargarlos en las cuadrillas
      if (data.savedExistingIngredients && data.savedExistingIngredients.length > 0) {
        AppModule.state.existingIngredients = [...data.savedExistingIngredients];
      }
      if (data.savedPotentialIngredients && data.savedPotentialIngredients.length > 0) {
        AppModule.state.potentialIngredients = [...data.savedPotentialIngredients];
      }
      AppModule.renderAll();

    } catch (err) {
      console.error(err);
      AppModule.showToast('Error de conexión al servidor', 'error');
    }
  },

  async register(username, email, password) {
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        AppModule.showToast(data.error || 'No se pudo crear la cuenta', 'error');
        return;
      }

      this.token = data.token;
      this.currentUser = {
        username: data.username,
        email: data.email
      };

      localStorage.setItem('smartcook_token', this.token);
      localStorage.setItem('smartcook_user', JSON.stringify(this.currentUser));

      this.updateUiLoggedIn();
      document.getElementById('auth-modal').classList.remove('open');
      AppModule.showToast(`¡Cuenta creada con éxito con Hash SHA-256! 🎉`, 'success');

    } catch (err) {
      console.error(err);
      AppModule.showToast('Error al registrar usuario', 'error');
    }
  },

  async checkSession() {
    const savedUser = localStorage.getItem('smartcook_user');
    if (this.token && savedUser) {
      try {
        this.currentUser = JSON.parse(savedUser);
        this.updateUiLoggedIn();
      } catch (e) {
        this.logout();
      }
    }
  },

  updateUiLoggedIn() {
    if (this.currentUser) {
      document.getElementById('btn-open-auth').style.display = 'none';
      const pill = document.getElementById('user-pill-container');
      pill.style.display = 'flex';
      document.getElementById('user-display-name').textContent = this.currentUser.username;
      document.getElementById('user-avatar-text').textContent = this.currentUser.username.charAt(0).toUpperCase();
    }
  },

  logout() {
    this.token = null;
    this.currentUser = null;
    localStorage.removeItem('smartcook_token');
    localStorage.removeItem('smartcook_user');
    document.getElementById('btn-open-auth').style.display = 'inline-flex';
    document.getElementById('user-pill-container').style.display = 'none';
    AppModule.showToast('Sesión cerrada correctamente', 'success');
  }
};
