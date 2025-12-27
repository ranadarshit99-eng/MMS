// Internationalization Manager
class I18n {
    constructor() {
        this.currentLang = localStorage.getItem('preferredLanguage') || 'en';
        this.translations = {};
        this.fallbackLang = 'en';
        this.rtlLanguages = ['ar'];
    }

    async loadLanguage(lang) {
        try {
            const response = await fetch(`i18n/locales/${lang}.json`);
            if (!response.ok) {
                throw new Error(`Failed to load ${lang} translations`);
            }
            this.translations[lang] = await response.json();
            return this.translations[lang];
        } catch (error) {
            console.error(`Error loading ${lang}:`, error);
            if (lang !== this.fallbackLang) {
                return this.loadLanguage(this.fallbackLang);
            }
            return {};
        }
    }

    async init(lang = null) {
        if (lang) {
            this.currentLang = lang;
        }
        await this.loadLanguage(this.currentLang);
        this.applyTranslations();
        this.updateDirection();
    }

    t(key) {
        const keys = key.split('.');
        let result = this.translations[this.currentLang];

        if (!result) {
            // Fallback to English
            result = this.translations[this.fallbackLang];
        }

        if (!result) {
            return key;
        }

        for (const k of keys) {
            if (result && typeof result === 'object' && k in result) {
                result = result[k];
            } else {
                // Try fallback language
                let fallbackResult = this.translations[this.fallbackLang];
                for (const fk of keys.slice(0, keys.indexOf(k) + 1)) {
                    if (fallbackResult && typeof fallbackResult === 'object' && fk in fallbackResult) {
                        fallbackResult = fallbackResult[fk];
                    } else {
                        return key;
                    }
                }
                return fallbackResult;
            }
        }

        return result || key;
    }

    applyTranslations() {
        document.querySelectorAll('[data-i18n]').forEach(element => {
            const key = element.getAttribute('data-i18n');
            element.textContent = this.t(key);
        });

        document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
            const key = element.getAttribute('data-i18n-placeholder');
            element.placeholder = this.t(key);
        });

        document.querySelectorAll('[data-i18n-title]').forEach(element => {
            const key = element.getAttribute('data-i18n-title');
            element.title = this.t(key);
        });

        document.querySelectorAll('[data-i18n-html]').forEach(element => {
            const key = element.getAttribute('data-i18n-html');
            element.innerHTML = this.t(key);
        });
    }

    updateDirection() {
        const isRTL = this.rtlLanguages.includes(this.currentLang);
        document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
        document.documentElement.lang = this.currentLang;
    }

    setLanguage(lang) {
        this.currentLang = lang;
        localStorage.setItem('preferredLanguage', lang);
        this.loadLanguage(lang).then(() => {
            this.applyTranslations();
            this.updateDirection();
            this.updateLanguageSelector();
        });
    }

    getCurrentLanguage() {
        return this.currentLang;
    }

    updateLanguageSelector() {
        const selector = document.getElementById('languageSelector');
        if (selector) {
            selector.value = this.currentLang;
        }
    }

    formatDate(date, format = 'short') {
        const d = new Date(date);
        const options = {
            short: { month: 'short', day: 'numeric', year: 'numeric' },
            long: { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' },
            time: { hour: '2-digit', minute: '2-digit' },
            datetime: { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }
        };

        return d.toLocaleDateString(this.currentLang, options[format] || options.short);
    }

    formatNumber(num) {
        return new Intl.NumberFormat(this.currentLang).format(num);
    }

    formatCurrency(amount, currency = 'USD') {
        return new Intl.NumberFormat(this.currentLang, {
            style: 'currency',
            currency: currency
        }).format(amount);
    }
}

// Global instance
const i18n = new I18n();

// Language switcher function
function switchLanguage(lang) {
    i18n.setLanguage(lang);
    // Re-render current page content
    if (typeof currentPage === 'function') {
        currentPage();
    }
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    i18n.init();
});