// Mobile menu toggle
const hamburger = document.getElementById('hamburger');
const navMenu = document.getElementById('navMenu');

hamburger.addEventListener('click', () => {
    navMenu.classList.toggle('active');
    hamburger.classList.toggle('active');
});

// Close mobile menu when clicking on a link
const navLinks = document.querySelectorAll('.nav-link');

navLinks.forEach(link => {
    link.addEventListener('click', () => {
        navMenu.classList.remove('active');
        hamburger.classList.remove('active');
    });
});

// Smooth scrolling for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            const offset = 80;
            const targetPosition = target.offsetTop - offset;
            
            window.scrollTo({
                top: targetPosition,
                behavior: 'smooth'
            });
        }
    });
});

// Navbar background change on scroll
const navbar = document.querySelector('.navbar');

window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
        navbar.style.boxShadow = '0 4px 6px rgba(0, 0, 0, 0.3)';
    } else {
        navbar.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.3)';
    }
});

// Modal functionality
const experienceCards = document.querySelectorAll('.experience-card, .project-card');
const modals = document.querySelectorAll('.modal');
const modalCloses = document.querySelectorAll('.modal-close');

console.log('Experience cards found:', experienceCards.length);
console.log('Modals found:', modals.length);
console.log('Close buttons found:', modalCloses.length);

// Open modal when clicking on experience card or button
experienceCards.forEach(card => {
    card.addEventListener('click', (e) => {
        const modalId = card.getAttribute('data-modal') + '-modal';
        console.log('Clicked card with modal ID:', modalId);
        const modal = document.getElementById(modalId);
        console.log('Modal element found:', modal);
        if (modal) {
            modal.classList.add('active');
            document.body.style.overflow = 'hidden'; // Prevent background scrolling
            console.log('Modal opened:', modalId);
        } else {
            console.error('Modal not found:', modalId);
        }
    });
});

// Close modal when clicking close button
modalCloses.forEach(closeBtn => {
    closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const modal = closeBtn.closest('.modal');
        modal.classList.remove('active');
        document.body.style.overflow = ''; // Restore scrolling
    });
});

// Close modal when clicking outside
modals.forEach(modal => {
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
            document.body.style.overflow = ''; // Restore scrolling
        }
    });
});

// Close modal with Escape key
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        modals.forEach(modal => {
            modal.classList.remove('active');
        });
        document.body.style.overflow = ''; // Restore scrolling
    }
});

// Intersection Observer for fade-in animations
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

// Observe all animated elements
const animatedElements = document.querySelectorAll('.experience-card, .project-card, .skill-category, .education-card');

animatedElements.forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(30px)';
    el.style.transition = 'opacity 0.6s ease-out, transform 0.6s ease-out';
    observer.observe(el);
});

// Active navigation link highlighting
const sections = document.querySelectorAll('section[id]');

function highlightNavigation() {
    const scrollY = window.pageYOffset;

    sections.forEach(current => {
        const sectionHeight = current.offsetHeight;
        const sectionTop = current.offsetTop - 100;
        const sectionId = current.getAttribute('id');
        
        if (scrollY > sectionTop && scrollY <= sectionTop + sectionHeight) {
            document.querySelector(`.nav-link[href="#${sectionId}"]`)?.classList.add('active');
        } else {
            document.querySelector(`.nav-link[href="#${sectionId}"]`)?.classList.remove('active');
        }
    });
}

window.addEventListener('scroll', highlightNavigation);

// Type writer effect for hero subtitle
const heroSubtitle = document.querySelector('.hero-subtitle');
if (heroSubtitle) {
    const originalText = heroSubtitle.textContent;
    heroSubtitle.textContent = '';
    
    let i = 0;
    function typeWriter() {
        if (i < originalText.length) {
            heroSubtitle.textContent += originalText.charAt(i);
            i++;
            setTimeout(typeWriter, 50);
        }
    }
    
    setTimeout(typeWriter, 500);
}

// Add dynamic year to footer
const footerYear = document.querySelector('.footer p');
if (footerYear) {
    const currentYear = new Date().getFullYear();
    footerYear.textContent = `© ${currentYear} Varsha Ravichandran. All rights reserved.`;
}

/* Chat assistant widget.
   Backend: worker/ (Cloudflare Worker running open-source models on Workers AI).
   After `npm run deploy` in worker/, paste the Worker URL below. Until then the
   widget stays hidden on the live site (it still shows on localhost for testing). */
const CHAT_API_URL = 'https://varsha-portfolio-chat.knowaboutvarsha.workers.dev/api/chat';

(function initChat() {
    const widget = document.getElementById('chatWidget');
    if (!widget) return;

    const configured = !CHAT_API_URL.includes('YOUR-SUBDOMAIN');
    const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname) || location.protocol === 'file:';
    if (!configured && !isLocal) return; // keep hidden on the live site until the backend is deployed
    widget.hidden = false;

    const toggle = document.getElementById('chatToggle');
    const win = document.getElementById('chatWindow');
    const closeBtn = document.getElementById('chatClose');
    const messagesEl = document.getElementById('chatMessages');
    const suggestionsEl = document.getElementById('chatSuggestions');
    const form = document.getElementById('chatForm');
    const input = document.getElementById('questionInput');
    const sendBtn = document.getElementById('sendQuestion');
 
    // Chips are worded as the visitor asking me; clicking one sends the matching question.
    const SUGGESTIONS = [
        { label: 'Your target roles', question: 'What roles are you looking for?' },
        { label: 'Your visa status', question: 'Do you need visa sponsorship?' },
        { label: 'Your best project', question: "What's your best project?" },
        { label: 'Your top skills', question: 'What are your top skills?' },
    ];
    const history = [];
    let greeted = false;
    let busy = false;

    // Renders plain text safely: "- " lines become bullets, **bold**, and links/emails become clickable.
    function renderRich(text, container) {
        const LINK_RE = /(https?:\/\/[^\s<>()]+[^\s<>().,;:!?]|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/gi;
        function appendInline(parent, str) {
            str.split(/(\*\*[^*]+\*\*)/g).forEach((chunk) => {
                if (/^\*\*[^*]+\*\*$/.test(chunk)) {
                    const b = document.createElement('strong');
                    b.textContent = chunk.slice(2, -2);
                    parent.appendChild(b);
                    return;
                }
                let last = 0;
                chunk.replace(LINK_RE, (m, _g, idx) => {
                    parent.appendChild(document.createTextNode(chunk.slice(last, idx)));
                    const a = document.createElement('a');
                    a.textContent = m;
                    a.href = m.includes('@') && !m.startsWith('http') ? `mailto:${m}` : m;
                    a.target = '_blank';
                    a.rel = 'noopener noreferrer';
                    parent.appendChild(a);
                    last = idx + m.length;
                    return m;
                });
                parent.appendChild(document.createTextNode(chunk.slice(last)));
            });
        }
        let list = null;
        text.split('\n').forEach((line) => {
            const bullet = line.match(/^\s*(?:[-*•]|\d+\.)\s+(.*)/);
            if (bullet) {
                if (!list) { list = document.createElement('ul'); container.appendChild(list); }
                const li = document.createElement('li');
                appendInline(li, bullet[1]);
                list.appendChild(li);
            } else if (line.trim()) {
                list = null;
                const p = document.createElement('p');
                appendInline(p, line);
                container.appendChild(p);
            }
        });
    }

    function addMessage(text, who) {
        const div = document.createElement('div');
        div.className = `chat-msg ${who}`;
        if (who === 'bot') renderRich(text, div); else div.textContent = text;
        messagesEl.appendChild(div);
        messagesEl.scrollTop = messagesEl.scrollHeight;
        return div;
    }

    function showTyping() {
        const div = document.createElement('div');
        div.className = 'chat-msg bot chat-typing';
        div.setAttribute('aria-label', 'Assistant is typing');
        div.innerHTML = '<span></span><span></span><span></span>';
        messagesEl.appendChild(div);
        messagesEl.scrollTop = messagesEl.scrollHeight;
        return div;
    }

    function renderSuggestions() {
        suggestionsEl.innerHTML = '';
        SUGGESTIONS.forEach((s) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'chat-chip';
            b.textContent = s.label;
            b.addEventListener('click', () => ask(s.question));
            suggestionsEl.appendChild(b);
        });
    }

    function setOpen(open) {
        win.classList.toggle('active', open);
        widget.classList.toggle('open', open);
        if (open) widget.classList.add('seen');
        win.setAttribute('aria-hidden', String(!open));
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close chat with Varsha' : 'Chat with Varsha');
        if (open) {
            if (!greeted) {
                addMessage("Hi, I'm Varsha! Thanks for stopping by. Ask me about the roles I'm looking for, my skills, projects, experience or work authorization.", 'bot');
                renderSuggestions();
                greeted = true;
            }
            setTimeout(() => input.focus(), 150);
        } else {
            toggle.focus();
        }
    }

    async function ask(question) {
        const q = question.trim();
        if (!q || busy) return;
        busy = true;
        sendBtn.disabled = true;
        suggestionsEl.innerHTML = '';
        addMessage(q, 'user');
        history.push({ role: 'user', content: q });
        input.value = '';
        const typing = showTyping();

        let answer;
        try {
            if (!configured) throw new Error('not configured');
            const res = await fetch(CHAT_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages: history.slice(-8) }),
            });
            const data = await res.json().catch(() => ({}));
            answer = data.answer || data.error;
        } catch (err) {
            answer = null;
        }
        typing.remove();

        if (answer) {
            addMessage(answer, 'bot');
            history.push({ role: 'assistant', content: answer });
        } else {
            let msg = "Sorry, my chat isn't working right now. Please email me at varsharavichandran6@gmail.com.";
            if (!configured) msg = 'The assistant backend is not connected yet. Set CHAT_API_URL in script.js.';
            // Browsers send Origin "null" from file:// pages, which the backend rejects.
            else if (location.protocol === 'file:') msg = 'The assistant only works when the site is served over http (for example VS Code Live Server, or the live GitHub Pages site), not opened as a file.';
            addMessage(msg, 'bot');
            history.pop(); // drop the unanswered question so the next request stays clean
        }
        busy = false;
        sendBtn.disabled = false;
        input.focus();
    }

    toggle.addEventListener('click', () => setOpen(!win.classList.contains('active')));
    closeBtn.addEventListener('click', () => setOpen(false));
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && win.classList.contains('active')) setOpen(false);
    });
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        ask(input.value);
    });
})();

/* Contact form, custom-styled inputs, submitted directly to Google Forms
   behind the scenes (no visible Google UI, no backend server).

   Entry IDs and the target URL were extracted from the live form's HTML.
   If you add, remove, or reorder questions in the Google Form, these will
   go stale and need to be re-extracted. */
const GOOGLE_FORM_ACTION = 'https://docs.google.com/forms/d/e/1FAIpQLSek85N4f0PbgGF_acNbpFLY7nyfcO8QK-0QAkmWnrY_2Z-Rlg/formResponse';
const GOOGLE_FORM_ENTRIES = {
    name: 'entry.1620060508',
    message: 'entry.1373501715',
    replyTo: 'entry.1857205363',
};

const contactForm = document.getElementById('contactForm');
const contactSubmit = document.getElementById('contactSubmit');
const contactStatus = document.getElementById('contactStatus');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LINKEDIN_RE = /^(https?:\/\/)?([\w-]+\.)?linkedin\.com\/.+/i;

contactForm?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('contactName').value.trim();
    const message = document.getElementById('contactMessage').value.trim();
    const replyTo = document.getElementById('contactReply').value.trim();
    const gotcha = document.getElementById('contactWebsite').value.trim(); // honeypot

    if (gotcha) {
        // Bot filled the hidden field, so pretend success and don't actually send.
        contactStatus.textContent = "Message sent! I'll get back to you soon.";
        contactStatus.className = 'contact-status success';
        contactForm.reset();
        return;
    }

    if (!name || !message || !replyTo) {
        contactStatus.textContent = 'Please fill in all fields.';
        contactStatus.className = 'contact-status error';
        return;
    }

    if (!EMAIL_RE.test(replyTo) && !LINKEDIN_RE.test(replyTo)) {
        contactStatus.textContent = 'Please enter a valid email address or LinkedIn profile URL.';
        contactStatus.className = 'contact-status error';
        return;
    }

    contactSubmit.disabled = true;
    contactSubmit.textContent = 'Sending...';
    contactStatus.textContent = '';
    contactStatus.className = 'contact-status';

    const body = new URLSearchParams({
        [GOOGLE_FORM_ENTRIES.name]: name,
        [GOOGLE_FORM_ENTRIES.message]: message,
        [GOOGLE_FORM_ENTRIES.replyTo]: replyTo,
    });

    try {
        // Google Forms doesn't send CORS headers, so the browser blocks us from
        // reading the response. 'no-cors' lets the POST go through anyway; we just
        // can't confirm success from the response itself, only that it didn't
        // fail at the network level (offline, DNS, etc).
        await fetch(GOOGLE_FORM_ACTION, {
            method: 'POST',
            mode: 'no-cors',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body,
        });
        contactStatus.textContent = "Message sent! I'll get back to you soon.";
        contactStatus.className = 'contact-status success';
        contactForm.reset();
    } catch (err) {
        console.error(err);
        contactStatus.textContent = 'Failed to send message (network error).';
        contactStatus.className = 'contact-status error';
    } finally {
        contactSubmit.disabled = false;
        contactSubmit.textContent = 'Send Message';
    }
});