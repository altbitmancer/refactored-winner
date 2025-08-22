class EncryptionAlgorithms {
    static xor(text, key, encrypt = true) {
        if (!text || !key) return '';
        
        try {
            let input = encrypt ? text : atob(text);
            let result = '';
            const keyLength = key.length;
            
            for (let i = 0; i < input.length; i++) {
                const textChar = input.charCodeAt(i);
                const keyChar = key.charCodeAt(i % keyLength);
                const processedChar = textChar ^ keyChar;
                result += String.fromCharCode(processedChar);
            }
            
            return encrypt ? btoa(result) : result;
        } catch (error) {
            return encrypt ? '' : 'Error: Invalid encrypted text';
        }
    }
    
    static caesar(text, key, encrypt = true) {
        if (!text) return '';
        
        const shift = parseInt(key) || 3;
        const actualShift = encrypt ? shift : -shift;
        
        return text.replace(/[a-zA-Z]/g, (char) => {
            const start = char <= 'Z' ? 65 : 97;
            return String.fromCharCode(
                ((char.charCodeAt(0) - start + actualShift + 26) % 26) + start
            );
        });
    }
    
    static base64(text, key, encrypt = true) {
        if (!text) return '';
        
        try {
            return encrypt ? btoa(text) : atob(text);
        } catch (error) {
            return encrypt ? '' : 'Error: Invalid base64 text';
        }
    }
    
    static reverse(text, key, encrypt = true) {
        if (!text) return '';
        return text.split('').reverse().join('');
    }
    
    static atbash(text, key, encrypt = true) {
        if (!text) return '';
        
        return text.replace(/[a-zA-Z]/g, (char) => {
            if (char <= 'Z') {
                return String.fromCharCode(90 - (char.charCodeAt(0) - 65));
            } else {
                return String.fromCharCode(122 - (char.charCodeAt(0) - 97));
            }
        });
    }
}

class SettingsManager {
    constructor() {
        this.defaultSettings = {
            theme: 'light',
            algorithm: 'xor',
            customColors: {
                primary: '#667eea',
                secondary: '#764ba2',
                background: '#ffffff',
                text: '#333333'
            },
            fontSize: 16,
            animations: true,
            sound: false,
            autoClear: false,
            showLineNumbers: false,
            clearClipboard: false,
            confirmClear: true
        };
        
        this.settings = this.loadSettings();
    }
    
    loadSettings() {
        try {
            const stored = localStorage.getItem('encryptorSettings');
            return stored ? { ...this.defaultSettings, ...JSON.parse(stored) } : this.defaultSettings;
        } catch (error) {
            return this.defaultSettings;
        }
    }
    
    saveSettings() {
        try {
            localStorage.setItem('encryptorSettings', JSON.stringify(this.settings));
            return true;
        } catch (error) {
            return false;
        }
    }
    
    updateSetting(key, value) {
        if (key.includes('.')) {
            const keys = key.split('.');
            this.settings[keys[0]][keys[1]] = value;
        } else {
            this.settings[key] = value;
        }
        this.saveSettings();
    }
    
    getSetting(key) {
        if (key.includes('.')) {
            const keys = key.split('.');
            return this.settings[keys[0]]?.[keys[1]];
        }
        return this.settings[key];
    }
    
    resetToDefaults() {
        this.settings = { ...this.defaultSettings };
        this.saveSettings();
    }
}

class SoundManager {
    constructor() {
        this.context = null;
        this.enabled = false;
    }
    
    enable() {
        this.enabled = true;
        if (!this.context) {
            this.context = new (window.AudioContext || window.webkitAudioContext)();
        }
    }
    
    disable() {
        this.enabled = false;
    }
    
    playSuccess() {
        if (!this.enabled || !this.context) return;
        
        const oscillator = this.context.createOscillator();
        const gainNode = this.context.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.context.destination);
        
        oscillator.frequency.setValueAtTime(800, this.context.currentTime);
        oscillator.frequency.setValueAtTime(1000, this.context.currentTime + 0.1);
        
        gainNode.gain.setValueAtTime(0.1, this.context.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.2);
        
        oscillator.start(this.context.currentTime);
        oscillator.stop(this.context.currentTime + 0.2);
    }
    
    playError() {
        if (!this.enabled || !this.context) return;
        
        const oscillator = this.context.createOscillator();
        const gainNode = this.context.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.context.destination);
        
        oscillator.frequency.setValueAtTime(400, this.context.currentTime);
        oscillator.frequency.setValueAtTime(200, this.context.currentTime + 0.15);
        
        gainNode.gain.setValueAtTime(0.1, this.context.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.3);
        
        oscillator.start(this.context.currentTime);
        oscillator.stop(this.context.currentTime + 0.3);
    }
}

class EncryptorApp {
    constructor() {
        this.settingsManager = new SettingsManager();
        this.soundManager = new SoundManager();
        this.clipboardTimeout = null;
        
        this.initElements();
        this.initEventListeners();
        this.applySettings();
        this.updateAlgorithmUI();
    }
    
    initElements() {
        this.inputText = document.getElementById('inputText');
        this.keyInput = document.getElementById('keyInput');
        this.outputText = document.getElementById('outputText');
        this.encryptBtn = document.getElementById('encryptBtn');
        this.decryptBtn = document.getElementById('decryptBtn');
        this.clearBtn = document.getElementById('clearBtn');
        this.copyBtn = document.getElementById('copyBtn');
        this.swapBtn = document.getElementById('swapBtn');
        this.settingsBtn = document.getElementById('settingsBtn');
        this.algorithmSelect = document.getElementById('algorithmSelect');
        this.keySection = document.getElementById('keySection');
        this.settingsModal = document.getElementById('settingsModal');
        this.closeModal = document.querySelector('.close');
        
        // Settings elements
        this.themeRadios = document.querySelectorAll('input[name="theme"]');
        this.customTheme = document.getElementById('customTheme');
        this.primaryColor = document.getElementById('primaryColor');
        this.secondaryColor = document.getElementById('secondaryColor');
        this.backgroundColor = document.getElementById('backgroundColor');
        this.textColor = document.getElementById('textColor');
        this.animationsEnabled = document.getElementById('animationsEnabled');
        this.soundEnabled = document.getElementById('soundEnabled');
        this.autoClearEnabled = document.getElementById('autoClearEnabled');
        this.showLineNumbers = document.getElementById('showLineNumbers');
        this.clearClipboardEnabled = document.getElementById('clearClipboardEnabled');
        this.confirmClearEnabled = document.getElementById('confirmClearEnabled');
        this.fontSizeSlider = document.getElementById('fontSizeSlider');
        this.fontSizeValue = document.getElementById('fontSizeValue');
        this.resetSettings = document.getElementById('resetSettings');
        this.saveSettings = document.getElementById('saveSettings');
    }
    
    initEventListeners() {
        // Main functionality
        this.encryptBtn.addEventListener('click', () => this.handleEncrypt());
        this.decryptBtn.addEventListener('click', () => this.handleDecrypt());
        this.clearBtn.addEventListener('click', () => this.handleClear());
        this.copyBtn.addEventListener('click', () => this.handleCopy());
        this.swapBtn.addEventListener('click', () => this.handleSwap());
        
        // Algorithm change
        this.algorithmSelect.addEventListener('change', () => this.handleAlgorithmChange());
        
        // Settings modal
        this.settingsBtn.addEventListener('click', () => this.openSettings());
        this.closeModal.addEventListener('click', () => this.closeSettings());
        this.settingsModal.addEventListener('click', (e) => {
            if (e.target === this.settingsModal) this.closeSettings();
        });
        
        // Theme settings
        this.themeRadios.forEach(radio => {
            radio.addEventListener('change', () => this.handleThemeChange());
        });
        
        // Custom colors
        [this.primaryColor, this.secondaryColor, this.backgroundColor, this.textColor].forEach(input => {
            input.addEventListener('change', () => this.updateCustomTheme());
        });
        
        // Other settings
        this.animationsEnabled.addEventListener('change', () => this.toggleAnimations());
        this.soundEnabled.addEventListener('change', () => this.toggleSound());
        this.showLineNumbers.addEventListener('change', () => this.toggleLineNumbers());
        this.fontSizeSlider.addEventListener('input', () => this.updateFontSize());
        
        // Settings buttons
        this.resetSettings.addEventListener('click', () => this.resetToDefaults());
        this.saveSettings.addEventListener('click', () => this.closeSettings());
        
        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
        
        // Escape key to close modal
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.settingsModal.style.display === 'block') {
                this.closeSettings();
            }
        });
    }
    
    handleAlgorithmChange() {
        const algorithm = this.algorithmSelect.value;
        this.settingsManager.updateSetting('algorithm', algorithm);
        this.updateAlgorithmUI();
        
        if (this.settingsManager.getSetting('autoClear')) {
            this.inputText.value = '';
            this.outputText.value = '';
        }
    }
    
    updateAlgorithmUI() {
        const algorithm = this.algorithmSelect.value;
        const needsKey = ['xor', 'caesar'].includes(algorithm);
        
        this.keySection.style.display = needsKey ? 'block' : 'none';
        
        // Update placeholder text
        if (algorithm === 'caesar') {
            this.keyInput.placeholder = 'Enter shift amount (e.g., 3)';
        } else {
            this.keyInput.placeholder = 'Enter encryption key';
        }
    }
    
    handleEncrypt() {
        const text = this.inputText.value.trim();
        const key = this.keyInput.value.trim();
        const algorithm = this.algorithmSelect.value;
        
        if (!text) {
            this.showMessage('Please enter text to encrypt', 'error');
            return;
        }
        
        const needsKey = ['xor', 'caesar'].includes(algorithm);
        if (needsKey && !key) {
            this.showMessage('Please enter an encryption key', 'error');
            return;
        }
        
        try {
            const encrypted = EncryptionAlgorithms[algorithm](text, key, true);
            this.outputText.value = encrypted;
            this.showMessage('Text encrypted successfully!', 'success');
        } catch (error) {
            this.showMessage('Encryption failed', 'error');
        }
    }
    
    handleDecrypt() {
        const text = this.inputText.value.trim();
        const key = this.keyInput.value.trim();
        const algorithm = this.algorithmSelect.value;
        
        if (!text) {
            this.showMessage('Please enter text to decrypt', 'error');
            return;
        }
        
        const needsKey = ['xor', 'caesar'].includes(algorithm);
        if (needsKey && !key) {
            this.showMessage('Please enter the decryption key', 'error');
            return;
        }
        
        try {
            const decrypted = EncryptionAlgorithms[algorithm](text, key, false);
            this.outputText.value = decrypted;
            
            if (decrypted.startsWith('Error:')) {
                this.showMessage('Decryption failed. Check your input and key.', 'error');
            } else {
                this.showMessage('Text decrypted successfully!', 'success');
            }
        } catch (error) {
            this.showMessage('Decryption failed', 'error');
        }
    }
    
    handleClear() {
        if (this.settingsManager.getSetting('confirmClear')) {
            if (!confirm('Are you sure you want to clear all text?')) {
                return;
            }
        }
        
        this.inputText.value = '';
        this.outputText.value = '';
        this.keyInput.value = '';
        this.showMessage('All fields cleared', 'info');
    }
    
    handleSwap() {
        const inputValue = this.inputText.value;
        const outputValue = this.outputText.value;
        
        this.inputText.value = outputValue;
        this.outputText.value = inputValue;
        
        this.showMessage('Text swapped!', 'info');
    }
    
    async handleCopy() {
        const text = this.outputText.value.trim();
        
        if (!text) {
            this.showMessage('No text to copy', 'error');
            return;
        }
        
        try {
            await navigator.clipboard.writeText(text);
            this.showMessage('Text copied to clipboard!', 'success');
            
            if (this.settingsManager.getSetting('clearClipboard')) {
                this.scheduleClipboardClear();
            }
        } catch (error) {
            this.fallbackCopy(text);
        }
    }
    
    scheduleClipboardClear() {
        if (this.clipboardTimeout) {
            clearTimeout(this.clipboardTimeout);
        }
        
        this.clipboardTimeout = setTimeout(async () => {
            try {
                await navigator.clipboard.writeText('');
                this.showMessage('Clipboard cleared for security', 'info');
            } catch (error) {
                // Ignore clipboard clear errors
            }
        }, 30000);
    }
    
    fallbackCopy(text) {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        
        try {
            document.execCommand('copy');
            this.showMessage('Text copied to clipboard!', 'success');
        } catch (error) {
            this.showMessage('Failed to copy text', 'error');
        }
        
        document.body.removeChild(textArea);
    }
    
    handleKeyboardShortcuts(e) {
        if (this.settingsModal.style.display === 'block') return;
        
        if (e.ctrlKey || e.metaKey) {
            switch (e.key) {
                case 'Enter':
                    e.preventDefault();
                    this.handleEncrypt();
                    break;
                case 'd':
                    e.preventDefault();
                    this.handleDecrypt();
                    break;
                case 'k':
                    e.preventDefault();
                    this.handleClear();
                    break;
                case ',':
                    e.preventDefault();
                    this.openSettings();
                    break;
            }
        }
        
        if (e.key === 'F2') {
            e.preventDefault();
            this.handleSwap();
        }
    }
    
    openSettings() {
        this.settingsModal.style.display = 'block';
        this.loadSettingsUI();
    }
    
    closeSettings() {
        this.settingsModal.style.display = 'none';
    }
    
    loadSettingsUI() {
        // Load theme
        const theme = this.settingsManager.getSetting('theme');
        document.querySelector(`input[name="theme"][value="${theme}"]`).checked = true;
        this.customTheme.className = theme === 'custom' ? 'custom-theme active' : 'custom-theme';
        
        // Load custom colors
        this.primaryColor.value = this.settingsManager.getSetting('customColors.primary');
        this.secondaryColor.value = this.settingsManager.getSetting('customColors.secondary');
        this.backgroundColor.value = this.settingsManager.getSetting('customColors.background');
        this.textColor.value = this.settingsManager.getSetting('customColors.text');
        
        // Load other settings
        this.animationsEnabled.checked = this.settingsManager.getSetting('animations');
        this.soundEnabled.checked = this.settingsManager.getSetting('sound');
        this.autoClearEnabled.checked = this.settingsManager.getSetting('autoClear');
        this.showLineNumbers.checked = this.settingsManager.getSetting('showLineNumbers');
        this.clearClipboardEnabled.checked = this.settingsManager.getSetting('clearClipboard');
        this.confirmClearEnabled.checked = this.settingsManager.getSetting('confirmClear');
        
        // Load font size
        this.fontSizeSlider.value = this.settingsManager.getSetting('fontSize');
        this.fontSizeValue.textContent = this.settingsManager.getSetting('fontSize') + 'px';
    }
    
    handleThemeChange() {
        const theme = document.querySelector('input[name="theme"]:checked').value;
        this.settingsManager.updateSetting('theme', theme);
        this.customTheme.className = theme === 'custom' ? 'custom-theme active' : 'custom-theme';
        this.applyTheme();
    }
    
    updateCustomTheme() {
        this.settingsManager.updateSetting('customColors.primary', this.primaryColor.value);
        this.settingsManager.updateSetting('customColors.secondary', this.secondaryColor.value);
        this.settingsManager.updateSetting('customColors.background', this.backgroundColor.value);
        this.settingsManager.updateSetting('customColors.text', this.textColor.value);
        
        if (this.settingsManager.getSetting('theme') === 'custom') {
            this.applyTheme();
        }
    }
    
    toggleAnimations() {
        const enabled = this.animationsEnabled.checked;
        this.settingsManager.updateSetting('animations', enabled);
        document.body.className = enabled ? '' : 'no-animations';
    }
    
    toggleSound() {
        const enabled = this.soundEnabled.checked;
        this.settingsManager.updateSetting('sound', enabled);
        
        if (enabled) {
            this.soundManager.enable();
        } else {
            this.soundManager.disable();
        }
    }
    
    toggleLineNumbers() {
        const enabled = this.showLineNumbers.checked;
        this.settingsManager.updateSetting('showLineNumbers', enabled);
        
        [this.inputText, this.outputText].forEach(textarea => {
            textarea.parentElement.className = enabled ? 
                textarea.parentElement.className + ' line-numbers' : 
                textarea.parentElement.className.replace(' line-numbers', '');
        });
    }
    
    updateFontSize() {
        const fontSize = this.fontSizeSlider.value;
        this.settingsManager.updateSetting('fontSize', fontSize);
        this.fontSizeValue.textContent = fontSize + 'px';
        document.documentElement.style.setProperty('--font-size', fontSize + 'px');
    }
    
    resetToDefaults() {
        if (confirm('Reset all settings to default values?')) {
            this.settingsManager.resetToDefaults();
            this.loadSettingsUI();
            this.applySettings();
        }
    }
    
    applySettings() {
        // Apply algorithm
        this.algorithmSelect.value = this.settingsManager.getSetting('algorithm');
        this.updateAlgorithmUI();
        
        // Apply theme
        this.applyTheme();
        
        // Apply animations
        document.body.className = this.settingsManager.getSetting('animations') ? '' : 'no-animations';
        
        // Apply sound
        if (this.settingsManager.getSetting('sound')) {
            this.soundManager.enable();
        }
        
        // Apply font size
        document.documentElement.style.setProperty('--font-size', this.settingsManager.getSetting('fontSize') + 'px');
        
        // Apply line numbers
        if (this.settingsManager.getSetting('showLineNumbers')) {
            [this.inputText, this.outputText].forEach(textarea => {
                textarea.parentElement.className += ' line-numbers';
            });
        }
    }
    
    applyTheme() {
        const theme = this.settingsManager.getSetting('theme');
        document.body.setAttribute('data-theme', theme);
        
        if (theme === 'custom') {
            const colors = this.settingsManager.settings.customColors;
            document.documentElement.style.setProperty('--primary-color', colors.primary);
            document.documentElement.style.setProperty('--secondary-color', colors.secondary);
            document.documentElement.style.setProperty('--background-color', colors.background);
            document.documentElement.style.setProperty('--text-color', colors.text);
        }
    }
    
    showMessage(message, type = 'info') {
        const existingMessage = document.querySelector('.message');
        if (existingMessage) {
            existingMessage.remove();
        }
        
        const messageEl = document.createElement('div');
        messageEl.className = 'message';
        messageEl.textContent = message;
        
        const colors = {
            success: 'var(--success-color)',
            error: 'var(--error-color)',
            info: 'var(--primary-color)'
        };
        
        const shouldAnimate = this.settingsManager.getSetting('animations');
        
        messageEl.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${colors[type] || colors.info};
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.2);
            z-index: 1001;
            font-weight: 500;
            ${shouldAnimate ? 'animation: slideIn 0.3s ease;' : ''}
        `;
        
        document.body.appendChild(messageEl);
        
        // Play sound
        if (type === 'success') {
            this.soundManager.playSuccess();
        } else if (type === 'error') {
            this.soundManager.playError();
        }
        
        setTimeout(() => {
            if (shouldAnimate) {
                messageEl.style.animation = 'slideOut 0.3s ease';
                setTimeout(() => {
                    if (messageEl.parentNode) {
                        messageEl.parentNode.removeChild(messageEl);
                    }
                }, 300);
            } else {
                if (messageEl.parentNode) {
                    messageEl.parentNode.removeChild(messageEl);
                }
            }
        }, 3000);
    }
}

// Animation styles
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new EncryptorApp();
});