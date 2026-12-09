import { initPage } from '../../utils/initPage.js';
import { db } from '../../utils/db.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let activeScrollTriggers = [];

async function renderHomeContent() {
  const config = await db.getLandingConfig();
  if (!config) return;

  // Clear old ScrollTriggers
  activeScrollTriggers.forEach(st => st.kill());
  activeScrollTriggers = [];

  // 1. Hero Content
  const heroBgImg = document.getElementById('hero-bg-media-img');
  const heroTagline = document.getElementById('hero-tagline-text');
  const heroTitle = document.getElementById('hero-title-text');
  const heroDesc = document.getElementById('hero-desc-text');

  if (heroBgImg) heroBgImg.src = config.heroBgImg;
  if (heroTagline) heroTagline.textContent = config.heroTagline;
  if (heroTitle) {
    const titleHtml = config.heroTitle || '';
    const hasGrow = /grow/i.test(titleHtml);
    const hasBusiness = /your\s+business/i.test(titleHtml);
    if (hasGrow && hasBusiness) {
      heroTitle.innerHTML = `
        <span class="hero-title-grow">GROW</span>
        <span class="hero-title-business">YOUR BUSINESS</span>
      `;
    } else {
      heroTitle.innerHTML = config.heroTitle;
    }
  }
  if (heroDesc) heroDesc.textContent = config.heroDescription;

  // 2. About Content
  const aboutSubtitle = document.getElementById('about-subtitle-text');
  const aboutTitle = document.getElementById('about-title-text');
  const aboutLead = document.getElementById('about-lead-text');
  const aboutBody = document.getElementById('about-body-text');
  
  const aboutStat1Num = document.getElementById('about-stat1-num');
  const aboutStat1Label = document.getElementById('about-stat1-label');
  const aboutStat2Num = document.getElementById('about-stat2-num');
  const aboutStat2Label = document.getElementById('about-stat2-label');
  const aboutStat3Num = document.getElementById('about-stat3-num');
  const aboutStat3Label = document.getElementById('about-stat3-label');

  const aboutCollageMain = document.getElementById('about-collage-main-img');
  const aboutCollageSub = document.getElementById('about-collage-sub-img');

  if (aboutSubtitle) aboutSubtitle.textContent = config.aboutSubtitle;
  if (aboutTitle) aboutTitle.innerHTML = config.aboutTitle;
  if (aboutLead) aboutLead.textContent = config.aboutLeadText;
  if (aboutBody) aboutBody.textContent = config.aboutBodyText;

  if (aboutStat1Num) {
    aboutStat1Num.setAttribute('data-count', config.aboutStat1Num);
    aboutStat1Num.textContent = '0';
  }
  if (aboutStat1Label) aboutStat1Label.textContent = config.aboutStat1Label;
  if (aboutStat2Num) {
    aboutStat2Num.setAttribute('data-count', config.aboutStat2Num);
    aboutStat2Num.textContent = '0';
  }
  if (aboutStat2Label) aboutStat2Label.textContent = config.aboutStat2Label;
  if (aboutStat3Num) {
    aboutStat3Num.setAttribute('data-count', config.aboutStat3Num);
    aboutStat3Num.textContent = '0';
  }
  if (aboutStat3Label) aboutStat3Label.textContent = config.aboutStat3Label;

  if (aboutCollageMain) aboutCollageMain.src = config.aboutCollageMain;
  if (aboutCollageSub) aboutCollageSub.src = config.aboutCollageSub;

  // 3. Featured Services (Capabilities)
  const servicesSubtitle = document.getElementById('services-subtitle-text');
  const servicesTitle = document.getElementById('services-title-text');
  const servicesList = document.getElementById('services-list-container');

  if (servicesSubtitle) servicesSubtitle.textContent = config.servicesSubtitle || "OUR CAPABILITIES";
  if (servicesTitle) servicesTitle.textContent = config.servicesTitle || "Handcrafted Services.";

  if (servicesList) {
    const servicesData = [
      { prefix: 'service1', key: 'social-media' },
      { prefix: 'service2', key: 'web-app-dev' },
      { prefix: 'service3', key: 'video-editing' },
      { prefix: 'service4', key: 'graphics-design' },
      { prefix: 'service5', key: 'brand-identity' },
      { prefix: 'service6', key: 'photography-videography' }
    ];

    servicesList.innerHTML = servicesData.map(s => {
      const num = config[`${s.prefix}Num`] || '';
      const title = config[`${s.prefix}Title`] || '';
      const desc = config[`${s.prefix}Desc`] || '';
      const tagsRaw = config[`${s.prefix}Tags`] || '';
      const img = config[`${s.prefix}Img`] || '';
      const tagsList = tagsRaw.split(',').map(t => `<li class="service-card-tag">${t.trim()}</li>`).join('');

      return `
        <div class="service-card" data-service="${s.key}" style="cursor: pointer;">
          ${img ? `
            <div class="service-card-img-wrap">
              <img src="${img}" alt="${title} Preview" class="service-card-img">
            </div>
          ` : ''}
          <div class="service-card-header">
            <h3 class="service-card-title">${title}</h3>
            <span class="service-card-num">${num}</span>
          </div>
          <p class="service-card-desc">${desc}</p>
          <ul class="service-card-tags">
            ${tagsList}
          </ul>
        </div>
      `;
    }).join('');

    // Bind click handlers to service cards to redirect to portfolio.html with query parameter
    const cards = servicesList.querySelectorAll('.service-card');
    cards.forEach(card => {
      card.addEventListener('click', () => {
        const serviceKey = card.getAttribute('data-service');
        let filterVal = '';
        switch(serviceKey) {
          case 'social-media': filterVal = 'Social Media Marketing'; break;
          case 'web-app-dev': filterVal = 'Website Development'; break;
          case 'video-editing': filterVal = 'Video Editing'; break;
          case 'graphics-design': filterVal = 'Graphic Design'; break;
          case 'brand-identity': filterVal = 'Brand Identity'; break;
          case 'photography-videography': filterVal = 'Photography'; break;
          default: filterVal = '';
        }
        if (filterVal) {
          window.location.href = `/portfolio.html?filter=${encodeURIComponent(filterVal)}`;
        }
      });
    });
  }

  // 4. Featured Portfolio (published & featured projects)
  const list = await db.getProjects();
  const publishedProjects = list.filter(p => p.status === 'published');
  const featured = publishedProjects.filter(p => p.featured === true || p.featured === 'true').slice(0, 8);
  const finalFeaturedList = featured.length > 0 ? featured : publishedProjects.slice(0, 8);

  const portfolioGrid = document.getElementById('featured-portfolio-grid');
  if (portfolioGrid) {
    if (finalFeaturedList.length === 0) {
      portfolioGrid.innerHTML = `
        <div style="grid-column: span 12; text-align: center; padding: 4rem 2rem; color: rgba(18,18,18,0.4);">
          <p class="font-accent">No published work found.</p>
        </div>
      `;
    } else {
      portfolioGrid.innerHTML = finalFeaturedList.map((project, idx) => {
        const sizeClass = idx % 3 === 0 ? 'p-large' : 'p-medium';
        const isHorizontal = ['video editing', 'videography', 'website development', 'software development', 'app development', 'social media marketing'].includes(project.category.toLowerCase());
        const horizontalClass = isHorizontal ? 'horizontal-thumb' : '';
        const videoMarkup = project.videoUrl
          ? `<video src="${project.videoUrl}" loop muted playsinline class="portfolio-hover-video" style="position: absolute; top:0; left:0; width:100%; height:100%; object-fit:cover; opacity:0; transition: opacity 0.4s ease; pointer-events: none; z-index: 1;"></video>`
          : '';

        const resolvedThumb = resolveProjectThumbnail(project);
        const imgMarkup = resolvedThumb
          ? `<img src="${resolvedThumb}" alt="${project.title}" class="portfolio-img" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
             <div class="portfolio-img-placeholder" style="width: 100%; height: 100%; display: none; align-items: center; justify-content: center; background: linear-gradient(135deg, #1c1c1c 0%, #0d0d0d 100%); border: 1px solid rgba(255,255,255,0.05); color: var(--accent); font-family: var(--font-display); font-size: 3rem; font-weight: 800; text-transform: uppercase;">${project.title.substring(0, 2)}</div>`
          : `<div class="portfolio-img-placeholder" style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #1c1c1c 0%, #0d0d0d 100%); border: 1px solid rgba(255,255,255,0.05); color: var(--accent); font-family: var(--font-display); font-size: 3rem; font-weight: 800; text-transform: uppercase;">${project.title.substring(0, 2)}</div>`;

        return `
          <div class="portfolio-item ${sizeClass} fade-in-up" data-id="${project.id}" style="cursor: pointer;">
            <div class="portfolio-img-container ${horizontalClass}">
              ${imgMarkup}
              ${videoMarkup}
              <div class="portfolio-overlay">
                <div class="portfolio-overlay-content">
                  <span class="portfolio-cat">${project.category.toUpperCase()}</span>
                  <h3 class="portfolio-name">${project.title}</h3>
                </div>
              </div>
            </div>
            <div class="portfolio-details">
              <span class="portfolio-meta">${project.category.toUpperCase()} / ${project.client.toUpperCase()}</span>
              <h4 class="portfolio-card-title">${project.title}</h4>
            </div>
          </div>
        `;
      }).join('');

      setupCardInteractions(portfolioGrid, publishedProjects);
    }
  }

  // 5. Testimonials
  const testSubtitle = document.getElementById('testimonials-subtitle-text');
  const testTitle = document.getElementById('testimonials-title-text');
  const testCarousel = document.getElementById('testimonials-carousel');

  if (testSubtitle) testSubtitle.textContent = config.testimonialsSubtitle;
  if (testTitle) testTitle.textContent = config.testimonialsTitle;

  if (testCarousel) {
    const reviews = [
      { prefix: 'testimonial1' },
      { prefix: 'testimonial2' },
      { prefix: 'testimonial3' },
      { prefix: 'testimonial4' }
    ];

    testCarousel.innerHTML = reviews.map(r => {
      const quote = config[`${r.prefix}Quote`] || '';
      const author = config[`${r.prefix}Author`] || '';
      const role = config[`${r.prefix}Role`] || '';

      return `
        <div class="testimonial-card">
          <div class="testimonial-quote-icon">“</div>
          <p class="testimonial-quote">${quote}</p>
          <div class="testimonial-author-wrap">
            <h4 class="testimonial-author">${author}</h4>
            <span class="testimonial-role">${role}</span>
          </div>
        </div>
      `;
    }).join('');
  }

  // 6. Contact Inquiries Parameters
  const contactEmailLink = document.getElementById('contact-email-link');
  const contactLocation = document.getElementById('contact-location-text');
  if (contactEmailLink) {
    contactEmailLink.href = `mailto:${config.contactEmail}`;
    contactEmailLink.textContent = config.contactEmail;
  }
  if (contactLocation) {
    contactLocation.textContent = config.contactLocation;
  }

  // 7. UGC Social Proof rendering
  const ugcGrid = document.getElementById('ugc-gallery-grid');
  if (ugcGrid) {
    const ugcList = await db.getUgcList();
    if (ugcList.length === 0) {
      ugcGrid.innerHTML = `
        <div style="grid-column: span 12; text-align: center; padding: 4rem 2rem; color: rgba(18,18,18,0.4);">
          <p class="font-accent">No community reels found.</p>
        </div>
      `;
    } else {
      ugcGrid.innerHTML = ugcList.map(ugc => {
        const thumb = resolveUgcThumbnail(ugc);
        const isVideo = !!ugc.videoUrl;
        
        return `
          <div class="portfolio-item p-medium fade-in-up ugc-item" data-id="${ugc.id}" style="cursor: pointer; width: 280px !important;">
            <div class="portfolio-img-container horizontal-thumb" style="height: 180px !important;">
              <img src="${thumb}" alt="${ugc.title}" class="portfolio-img" onerror="this.src='/src/assets/hero_concept.png';">
              ${isVideo ? `
                <div class="play-icon-overlay" style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 44px; height: 44px; border-radius: 50%; background: rgba(18,18,18,0.8); border: 1px solid rgba(255,255,255,0.25); display: flex; align-items: center; justify-content: center; z-index: 5; transition: background-color 0.3s ease;">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" style="color: var(--accent); margin-left: 2px;">
                    <polygon points="5 3 19 12 5 21 5 3"></polygon>
                  </svg>
                </div>
              ` : ''}
              <div class="portfolio-overlay">
                <div class="portfolio-overlay-content">
                  <span class="portfolio-cat">${(ugc.category || 'UGC').toUpperCase()}</span>
                  <h3 class="portfolio-name">${ugc.title}</h3>
                </div>
              </div>
            </div>
            <div class="portfolio-details">
              <span class="portfolio-meta">${(ugc.category || 'UGC').toUpperCase()}</span>
              <h4 class="portfolio-card-title">${ugc.title}</h4>
            </div>
          </div>
        `;
      }).join('');

      // Click listener for UGC lightbox
      ugcGrid.querySelectorAll('.ugc-item').forEach(item => {
        const ugcId = item.getAttribute('data-id');
        const ugc = ugcList.find(u => String(u.id) === String(ugcId));
        if (ugc) {
          item.addEventListener('click', () => {
            openMediaLightbox({
              id: ugc.id,
              title: ugc.title,
              category: ugc.category || 'UGC Reels',
              client: 'Growlix Community',
              videoUrl: ugc.videoUrl || '',
              coverImage: resolveUgcThumbnail(ugc),
              detailedDescription: `Community submitted media featuring: ${ugc.title}. Handcrafted digital motion showcases and digital client testimonies.`,
              technologies: ugc.category || 'UGC',
              completionDate: ugc.created_at
            });
          });
        }
      });
    }
  }
}

function resolveUgcThumbnail(ugcItem) {
  if (ugcItem.thumbnail) return ugcItem.thumbnail;
  if (ugcItem.videoUrl) {
    const ytReg = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=|shorts\/)([^#\&\?]*).*/;
    const match = ugcItem.videoUrl.match(ytReg);
    if (match && match[2].length === 11) {
      return `https://img.youtube.com/vi/${match[2]}/hqdefault.jpg`;
    }
  }
  return '/src/assets/hero_concept.png';
}

function setupCardInteractions(container, projects) {
  container.querySelectorAll('.portfolio-item').forEach(item => {
    const projectId = item.getAttribute('data-id');
    const project = projects.find(p => String(p.id) === String(projectId));
    const hoverVideo = item.querySelector('.portfolio-hover-video');
    const hoverImg = item.querySelector('.portfolio-img');

    item.addEventListener('click', () => {
      if (project) {
        openMediaLightbox(project);
      }
    });

    item.addEventListener('mouseenter', () => {
      if (hoverVideo) {
        hoverVideo.style.opacity = '1';
        hoverVideo.play().catch(e => console.log("Video autoplay blocked:", e));
      }
      if (hoverImg) {
        hoverImg.style.transform = 'scale(1.04)';
      }
    });

    item.addEventListener('mouseleave', () => {
      if (hoverVideo) {
        hoverVideo.style.opacity = '0';
        hoverVideo.pause();
        hoverVideo.currentTime = 0;
      }
      if (hoverImg) {
        hoverImg.style.transform = 'scale(1)';
      }
    });
  });
}

function openMediaLightbox(project) {
  const modal = document.getElementById('media-lightbox-modal');
  const mediaContainer = document.getElementById('lightbox-media-container');
  const catEl = document.getElementById('lightbox-category');
  const titleEl = document.getElementById('lightbox-title');
  const descEl = document.getElementById('lightbox-description');
  const closeBtn = document.getElementById('btn-lightbox-close');

  if (!modal || !mediaContainer) return;

  mediaContainer.innerHTML = '';

  // Dynamic Editorial Info Panel Generation
  const infoContainer = document.getElementById('lightbox-info-container');
  if (infoContainer) {
    const dateStr = project.completionDate ? new Date(project.completionDate).getFullYear() : '2026';
    const techTags = project.technologies 
      ? project.technologies.split(',').map(t => `<span style="background: rgba(255,255,255,0.06); padding: 0.25rem 0.6rem; border-radius: 4px; font-size: 0.72rem; border: 1px solid rgba(255,255,255,0.05); color: rgba(255,255,255,0.85);">${t.trim()}</span>`).join(' ') 
      : '';

    infoContainer.innerHTML = `
      <div class="lightbox-info-header" style="margin-bottom: 1.2rem; text-align: left;">
        <span style="font-size: 0.75rem; letter-spacing: 0.15em; color: var(--accent); text-transform: uppercase; font-family: var(--font-sans); font-weight: 700;">${project.category.toUpperCase()}</span>
        <h3 style="margin: 0.4rem 0 0.8rem 0; font-family: var(--font-display); font-size: 2.2rem; font-weight: 800; color: #ffffff; line-height: 1.1; letter-spacing: -0.01em;">${project.title}</h3>
      </div>
      
      <div class="lightbox-meta-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 1.2rem; padding: 1.2rem 0; border-top: 1px solid rgba(255,255,255,0.08); border-bottom: 1px solid rgba(255,255,255,0.08); margin-bottom: 1.5rem; font-family: var(--font-sans); font-size: 0.82rem; text-align: left;">
        <div>
          <span style="color: rgba(255,255,255,0.4); text-transform: uppercase; letter-spacing: 0.05em; display: block; margin-bottom: 0.2rem; font-size: 0.7rem; font-weight: 600;">Client</span>
          <strong style="color: #ffffff; font-weight: 600; font-size: 0.9rem;">${project.client || 'Creative Studio'}</strong>
        </div>
        <div>
          <span style="color: rgba(255,255,255,0.4); text-transform: uppercase; letter-spacing: 0.05em; display: block; margin-bottom: 0.2rem; font-size: 0.7rem; font-weight: 600;">Year</span>
          <strong style="color: #ffffff; font-weight: 600; font-size: 0.9rem;">${dateStr}</strong>
        </div>
        ${techTags ? `
        <div style="grid-column: span 2;">
          <span style="color: rgba(255,255,255,0.4); text-transform: uppercase; letter-spacing: 0.05em; display: block; margin-bottom: 0.4rem; font-size: 0.7rem; font-weight: 600;">Keywords & Tech</span>
          <div style="display: flex; flex-wrap: wrap; gap: 0.4rem;">
            ${techTags}
          </div>
        </div>
        ` : ''}
      </div>

      <div class="lightbox-desc-wrap" style="margin-bottom: 2rem; text-align: left;">
        <span style="color: rgba(255,255,255,0.4); text-transform: uppercase; letter-spacing: 0.05em; display: block; margin-bottom: 0.4rem; font-family: var(--font-sans); font-size: 0.7rem; font-weight: 600;">Description</span>
        <p style="color: #cccccc; font-size: 0.92rem; line-height: 1.65; font-family: var(--font-sans); margin: 0;">
          ${project.detailedDescription || project.shortDescription || 'No detailed case study description provided for this visual production.'}
        </p>
      </div>

      <div id="lightbox-action-wrap" style="display: flex; width: 100%; text-align: left;"></div>
    `;
  }

  // Helper to detect vertical ratio for UGC shorts/reels
  const isVertical = project.videoLayout === 'portrait' || (project.videoUrl && (
    project.videoUrl.toLowerCase().includes('/shorts/') ||
    project.videoUrl.toLowerCase().includes('instagram.com') ||
    project.videoUrl.toLowerCase().includes('tiktok.com') ||
    project.videoUrl.toLowerCase().includes('#portrait') ||
    (project.category && (
      project.category.toLowerCase().includes('shorts') ||
      project.category.toLowerCase().includes('reel') ||
      project.category.toLowerCase().includes('instagram') ||
      project.category.toLowerCase().includes('review')
    )) ||
    (project.title && (
      project.title.toLowerCase().includes('short') ||
      project.title.toLowerCase().includes('reel')
    ))
  ));

  // Handle Media Preview Rendering
  if (project.videoUrl) {
    const isYoutube = project.videoUrl.includes('youtube.com') || project.videoUrl.includes('youtu.be');
    const isInstagram = project.videoUrl.includes('instagram.com');
    if (isYoutube) {
      const embed = getYoutubeEmbedUrl(project.videoUrl);
      if (isVertical) {
        mediaContainer.innerHTML = `
          <div class="lightbox-media-wrapper">
            <iframe src="${embed}" frameborder="0" allow="autoplay; encrypted-media" allowfullscreen class="lightbox-iframe"></iframe>
          </div>
        `;
      } else {
        mediaContainer.innerHTML = `
          <div class="lightbox-media-wrapper landscape-media">
            <iframe src="${embed}" frameborder="0" allow="autoplay; encrypted-media" allowfullscreen class="lightbox-iframe"></iframe>
          </div>
        `;
      }
    } else if (isInstagram) {
      const embed = getInstagramEmbedUrl(project.videoUrl);
      mediaContainer.innerHTML = `
        <div class="lightbox-media-wrapper">
          <iframe src="${embed}" frameborder="0" allowtransparency="true" allowfullscreen="true" class="lightbox-iframe"></iframe>
        </div>
      `;
    } else {
      const wrapperClass = isVertical ? 'lightbox-media-wrapper' : 'lightbox-media-wrapper landscape-media';
      mediaContainer.innerHTML = `
        <div class="${wrapperClass}">
          <video src="${project.videoUrl}" controls autoplay class="lightbox-video"></video>
        </div>
      `;
    }
  } else {
    const resolvedThumb = resolveProjectThumbnail(project);
    // Remove duplicates from the gallery array if thumbnail is already present
    let galleryList = Array.isArray(project.gallery) ? project.gallery : [];
    const images = [resolvedThumb, ...galleryList].filter(Boolean).filter((val, idx, self) => self.indexOf(val) === idx);
    
    if (images.length > 1) {
      // Render slide container HTML
      let slideItems = images.map((img, idx) => `
        <div class="lightbox-slide ${idx === 0 ? 'active' : ''}" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; opacity: ${idx === 0 ? 1 : 0}; transition: opacity 0.5s ease; display: flex; align-items: center; justify-content: center; z-index: 1;">
          <img src="${img}" style="max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 8px;">
        </div>
      `).join('');

      let dots = images.map((_, idx) => `
        <span class="lightbox-dot ${idx === 0 ? 'active' : ''}" data-index="${idx}" style="width: 8px; height: 8px; border-radius: 50%; background: rgba(255,255,255,0.35); cursor: pointer; transition: all 0.3s; ${idx === 0 ? 'background: #ffffff; transform: scale(1.2);' : ''}"></span>
      `).join('');

      mediaContainer.innerHTML = `
        <div class="lightbox-media-wrapper landscape-media" style="position: relative; overflow: hidden; background: #080808; border-radius: 12px; height: 100%; width: 100%; min-height: 380px; border: 1px solid rgba(255,255,255,0.05); display: flex; align-items: center; justify-content: center;">
          <div class="lightbox-slides-container" style="position: relative; width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;">
            ${slideItems}
          </div>
          
          <!-- Navigation Arrows -->
          <button class="lightbox-arrow prev">&lsaquo;</button>
          <button class="lightbox-arrow next">&rsaquo;</button>
          
          <!-- Dots Container -->
          <div class="lightbox-dots-container" style="position: absolute; bottom: 1.2rem; left: 50%; transform: translateX(-50%); display: flex; gap: 0.5rem; z-index: 10;">
            ${dots}
          </div>
        </div>
      `;

      // Slideshow logic
      let activeIndex = 0;
      const slides = mediaContainer.querySelectorAll('.lightbox-slide');
      const dotEls = mediaContainer.querySelectorAll('.lightbox-dot');
      
      const showSlide = (index) => {
        slides.forEach((slide, idx) => {
          slide.style.opacity = idx === index ? '1' : '0';
          slide.style.zIndex = idx === index ? '2' : '1';
        });
        dotEls.forEach((dot, idx) => {
          dot.style.background = idx === index ? '#ffffff' : 'rgba(255,255,255,0.35)';
          dot.style.transform = idx === index ? 'scale(1.2)' : 'scale(1)';
        });
        activeIndex = index;
      };

      mediaContainer.querySelector('.lightbox-arrow.prev').addEventListener('click', (e) => {
        e.stopPropagation();
        let idx = activeIndex - 1;
        if (idx < 0) idx = images.length - 1;
        showSlide(idx);
      });

      mediaContainer.querySelector('.lightbox-arrow.next').addEventListener('click', (e) => {
        e.stopPropagation();
        let idx = activeIndex + 1;
        if (idx >= images.length) idx = 0;
        showSlide(idx);
      });

      dotEls.forEach(dot => {
        dot.addEventListener('click', (e) => {
          e.stopPropagation();
          const idx = parseInt(dot.getAttribute('data-index'));
          showSlide(idx);
        });
      });
      
    } else if (images.length === 1) {
      mediaContainer.innerHTML = `
        <div class="lightbox-media-wrapper landscape-media">
          <div class="lightbox-img-wrapper">
            <img src="${images[0]}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
            <div class="lightbox-img-fallback" style="display: none; width: 100%; height: 100%; min-height: 300px; align-items: center; justify-content: center; background: linear-gradient(135deg, #1c1c1c 0%, #0d0d0d 100%); border: 1px solid rgba(255,255,255,0.05); border-radius: 12px; color: var(--accent); font-family: var(--font-display); font-size: 5rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em;">
              ${project.title.substring(0, 2)}
            </div>
          </div>
        </div>
      `;
    } else {
      mediaContainer.innerHTML = `<div style="color: #777; padding: 4rem;">No preview media available</div>`;
    }
  }

  // Handle action button rendering
  const actionWrap = document.getElementById('lightbox-action-wrap');
  if (actionWrap) {
    actionWrap.innerHTML = '';
    const link = project.demoUrl || project.videoUrl;
    if (link) {
      let cleanUrl = link.trim();
      if (!/^https?:\/\//i.test(cleanUrl)) {
        cleanUrl = 'https://' + cleanUrl;
      }
      
      let buttonText = 'Visit Project Link';
      if (project.videoUrl) {
        const isYoutube = project.videoUrl.includes('youtube.com') || project.videoUrl.includes('youtu.be');
        const isInstagram = project.videoUrl.includes('instagram.com');
        if (isYoutube) {
          const isChannel = project.videoUrl.includes('/channel/') || 
                            project.videoUrl.includes('/c/') || 
                            project.videoUrl.includes('/user/') || 
                            project.videoUrl.includes('@');
          buttonText = isChannel ? 'Visit YouTube Channel' : 'Watch on YouTube';
        } else if (isInstagram) {
          buttonText = 'Watch on Instagram';
        } else {
          buttonText = 'Watch Video';
        }
      } else if (project.demoUrl) {
        buttonText = 'Visit Live Website';
      }

      actionWrap.innerHTML = `
        <a href="${cleanUrl}" target="_blank" class="btn-lightbox-action">
          <span>${buttonText}</span>
        </a>
      `;
    }
  }

  modal.style.display = 'flex';
  document.body.style.overflow = 'hidden';
  document.body.classList.add('lightbox-active');
  if (window.lenis) window.lenis.stop();
  
  gsap.fromTo(modal, 
    { opacity: 0 }, 
    { opacity: 1, duration: 0.4, ease: 'power2.out', onComplete: () => { modal.style.pointerEvents = 'auto'; } }
  );

  const closeHandler = () => {
    gsap.to(modal, {
      opacity: 0,
      duration: 0.35,
      ease: 'power2.inOut',
      onComplete: () => {
        modal.style.display = 'none';
        modal.style.pointerEvents = 'none';
        document.body.style.overflow = '';
        document.body.classList.remove('lightbox-active');
        if (window.lenis) window.lenis.start();
        mediaContainer.innerHTML = '';
      }
    });
    closeBtn.removeEventListener('click', closeHandler);
    modal.removeEventListener('click', bgClickHandler);
  };

  const bgClickHandler = (e) => {
    if (e.target === modal || e.target.classList.contains('lightbox-content-container') || e.target.id === 'lightbox-media-container') {
      closeHandler();
    }
  };

  closeBtn.addEventListener('click', closeHandler);
  modal.addEventListener('click', bgClickHandler);
}

function getYoutubeEmbedUrl(url) {
  if (!url) return '';
  let videoId = '';
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=|shorts\/)([^#\&\?]*).*/;
  const match = url.match(regExp);
  if (match && match[2].length === 11) {
    videoId = match[2];
  }
  if (videoId) {
    return `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
  }
  return url;
}

function initHomeAnimations() {
  if (prefersReducedMotion) {
    gsap.set(['.main-header', '.hero-tagline', '.hero-title', '.hero-description', '.hero-cta-wrap', '.hero-bg-img', '.hero-scroll-indicator'], { opacity: 1, y: 0, scale: 1 });
    gsap.set('.fade-in-up, .lead-paragraph, .body-paragraph, .stats-grid, .service-card, .testimonials-carousel-wrapper', { opacity: 1, y: 0 });
    return;
  }

  // 1. Initial Load timeline
  const timelines = gsap.timeline();
  timelines
    .fromTo('.main-header', { y: -25, opacity: 0 }, { y: 0, opacity: 1, duration: 0.75, ease: 'power3.out' })
    .fromTo('.hero-bg-img', { scale: 1.05, opacity: 0 }, { scale: 1, opacity: 0.58, duration: 1.2, ease: 'power3.out' }, '-=0.6')
    .fromTo('.hero-tagline', { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power2.out' }, '-=0.9')
    .fromTo('.hero-title', { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.75, ease: 'power3.out' }, '-=0.75')
    .fromTo('.hero-description', { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: 'power2.out' }, '-=0.65')
    .fromTo('.hero-cta-wrap', { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, ease: 'power2.out' }, '-=0.6')
    .fromTo('.hero-scroll-indicator', { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: 'power2.out' }, '-=0.5');

  // 2. Scroll count trigger
  const statNumbers = document.querySelectorAll('.stat-number');
  statNumbers.forEach((stat) => {
    const targetCount = parseInt(stat.getAttribute('data-count'), 10) || 0;
    const countObj = { val: 0 };
    
    const st = ScrollTrigger.create({
      trigger: stat,
      start: 'top 95%',
      once: true,
      onEnter: () => {
        gsap.to(countObj, {
          val: targetCount,
          duration: 1.5,
          ease: 'power3.out',
          onUpdate: () => {
            stat.innerText = Math.floor(countObj.val);
          }
        });
      }
    });
    activeScrollTriggers.push(st);
  });

  // 3. Static Service Cards (No accordions required)

  // 4. Testimonials Drag
  initTestimonialsDrag();



  // 6. General Scroll Fade Reveals
  const fadeElements = document.querySelectorAll('.fade-in-up, .lead-paragraph, .body-paragraph, .stats-grid, .service-card, .testimonials-carousel-wrapper, .portfolio-item, .section-card-wrapper');
  fadeElements.forEach(el => {
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top 90%',
      once: true,
      onEnter: () => {
        gsap.fromTo(el,
          { opacity: 0, y: 15 },
          { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' }
        );
      }
    });
    activeScrollTriggers.push(st);
  });

  // Masks
  const maskImages = document.querySelectorAll('.mask-reveal, .collage-main, .collage-sub');
  maskImages.forEach((img) => {
    const st = ScrollTrigger.create({
      trigger: img,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        img.classList.add('revealed');
      }
    });
    activeScrollTriggers.push(st);
  });

  ScrollTrigger.refresh();
}

function initTestimonialsDrag() {
  const carouselWrapper = document.getElementById('testimonials-carousel-wrapper');
  const carousel = document.getElementById('testimonials-carousel');
  
  if (carouselWrapper && carousel) {
    let isDown = false;
    let isHovered = false;
    let startX;
    let xTranslation = 0;
    let velocity = 0;
    let animationFrameId = null;
    let autoplayId = null;
    let resumeTimeout = null;
    const autoplaySpeed = 0.6; // pixels per frame (leftwards)

    carousel.style.transform = 'translate3d(0px, 0, 0)';

    function startAutoplay() {
      if (autoplayId) return;
      
      function step() {
        if (!isDown) {
          const minTranslate = -(carousel.scrollWidth - carouselWrapper.clientWidth);
          if (minTranslate < 0) {
            xTranslation -= autoplaySpeed;
            if (xTranslation <= minTranslate) {
              xTranslation = 0; // Wrap around to beginning
            }
            carousel.style.transform = `translate3d(${xTranslation}px, 0, 0)`;
          }
        }
        autoplayId = requestAnimationFrame(step);
      }
      autoplayId = requestAnimationFrame(step);
    }

    function stopAutoplay() {
      if (autoplayId) {
        cancelAnimationFrame(autoplayId);
        autoplayId = null;
      }
    }

    function requestResume() {
      if (resumeTimeout) clearTimeout(resumeTimeout);
      resumeTimeout = setTimeout(() => {
        startAutoplay();
      }, 1500);
    }

    carouselWrapper.addEventListener('mouseleave', () => {
      isDown = false;
      carousel.classList.remove('dragging');
      applyInertia();
      requestResume();
    });

    carouselWrapper.addEventListener('mousedown', (e) => {
      isDown = true;
      stopAutoplay();
      carousel.classList.add('dragging');
      startX = e.pageX - xTranslation;
      cancelAnimationFrame(animationFrameId);
    });

    carouselWrapper.addEventListener('mouseup', () => {
      isDown = false;
      carousel.classList.remove('dragging');
      applyInertia();
      requestResume();
    });

    carouselWrapper.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      e.preventDefault();
      
      const x = e.pageX;
      const walk = x - startX;
      const minTranslate = -(carousel.scrollWidth - carouselWrapper.clientWidth);
      const maxTranslate = 0;
      
      let targetTranslation = walk;
      if (targetTranslation > maxTranslate) {
        targetTranslation = targetTranslation * 0.3;
      } else if (targetTranslation < minTranslate) {
        targetTranslation = minTranslate + (targetTranslation - minTranslate) * 0.3;
      }
      
      velocity = targetTranslation - xTranslation;
      xTranslation = targetTranslation;
      carousel.style.transform = `translate3d(${xTranslation}px, 0, 0)`;
    });

    // Touch support
    carouselWrapper.addEventListener('touchstart', (e) => {
      isDown = true;
      stopAutoplay();
      carousel.classList.add('dragging');
      startX = e.touches[0].pageX - xTranslation;
      cancelAnimationFrame(animationFrameId);
    }, { passive: true });

    carouselWrapper.addEventListener('touchend', () => {
      isDown = false;
      carousel.classList.remove('dragging');
      applyInertia();
      requestResume();
    }, { passive: true });

    carouselWrapper.addEventListener('touchmove', (e) => {
      if (!isDown) return;
      const x = e.touches[0].pageX;
      const walk = x - startX;
      const minTranslate = -(carousel.scrollWidth - carouselWrapper.clientWidth);
      const maxTranslate = 0;
      
      let targetTranslation = walk;
      if (targetTranslation > maxTranslate) {
        targetTranslation = targetTranslation * 0.3;
      } else if (targetTranslation < minTranslate) {
        targetTranslation = minTranslate + (targetTranslation - minTranslate) * 0.3;
      }
      
      velocity = targetTranslation - xTranslation;
      xTranslation = targetTranslation;
      carousel.style.transform = `translate3d(${xTranslation}px, 0, 0)`;
    }, { passive: true });

    function applyInertia() {
      const friction = 0.95;
      velocity *= friction;
      xTranslation += velocity;
      
      const minTranslate = -(carousel.scrollWidth - carouselWrapper.clientWidth);
      const maxTranslate = 0;
      
      if (xTranslation > maxTranslate) {
        xTranslation += (maxTranslate - xTranslation) * 0.15;
        velocity = 0;
      } else if (xTranslation < minTranslate) {
        xTranslation += (minTranslate - xTranslation) * 0.15;
        velocity = 0;
      }
      
      carousel.style.transform = `translate3d(${xTranslation}px, 0, 0)`;
      
      if (Math.abs(velocity) > 0.05 || xTranslation > maxTranslate || xTranslation < minTranslate) {
        animationFrameId = requestAnimationFrame(applyInertia);
      }
    }

    startAutoplay();
  }
}

function initContactForm() {
  const contactForm = document.getElementById('contact-form');
  const successMessage = document.getElementById('form-success');
  if (contactForm && successMessage) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const name = document.getElementById('form-name').value;
      const email = document.getElementById('form-email').value;
      const message = document.getElementById('form-message').value;
      
      const interests = [];
      document.querySelectorAll('input[name="interest"]:checked').forEach(cb => {
        interests.push(cb.value);
      });
      const servicesText = interests.join(', ') || 'General Inquiry';

      try {
        await db.createQuery({
          name,
          email,
          query_type: 'contact',
          event_type: servicesText,
          message
        });
      } catch (err) {
        console.error("Failed to save contact query:", err);
      }

      const formTl = gsap.timeline();
      formTl.to(contactForm, { 
        opacity: 0, 
        y: -10, 
        duration: 0.4, 
        onComplete: () => {
          contactForm.style.display = 'none';
          successMessage.style.display = 'block';
        }
      });
      formTl.fromTo(successMessage, 
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }
      );
    });
  }
}

/* ==========================================================================
   INTERACTIVE APPOINTMENT CALENDAR SCHEDULER MODULE
   ========================================================================== */
function initAppointmentScheduler() {
  let currentDate = new Date();
  let selectedDate = null;
  let selectedTimeSlot = null;

  const monthNames = [
    "January", "February", "March", "April", "May", "June", 
    "July", "August", "September", "October", "November", "December"
  ];

  const monthYearDisplay = document.getElementById('calendar-month-year');
  const daysGrid = document.getElementById('calendar-days-grid');
  const prevBtn = document.getElementById('prev-month-btn');
  const nextBtn = document.getElementById('next-month-btn');
  const selectedDateDisplay = document.getElementById('booking-selected-date-display');
  const timeSlotsGrid = document.getElementById('booking-time-slots-grid');
  
  const bookingForm = document.getElementById('appointment-booking-form');
  const successContainer = document.getElementById('appointment-success-container');
  const successDateTime = document.getElementById('success-confirmed-datetime');
  const resetSchedulerBtn = document.getElementById('btn-reset-booking-scheduler');

  if (!daysGrid || !bookingForm) return;

  function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    if (monthYearDisplay) {
      monthYearDisplay.textContent = `${monthNames[month]} ${year}`;
    }

    daysGrid.innerHTML = '';

    // First day of the month
    const firstDayIndex = new Date(year, month, 1).getDay();
    // Last day of the month
    const lastDay = new Date(year, month + 1, 0).getDate();
    // Today's date
    const today = new Date();

    // Render blank spaces for previous month offset
    for (let i = 0; i < firstDayIndex; i++) {
      const blank = document.createElement('div');
      daysGrid.appendChild(blank);
    }

    // Render current month days
    for (let day = 1; day <= lastDay; day++) {
      const dayEl = document.createElement('div');
      dayEl.classList.add('calendar-day');
      dayEl.textContent = day;

      const dateOfEl = new Date(year, month, day);

      // Disable past days
      // Normalize dates to midnight for clean comparison
      const checkDate = new Date(dateOfEl.getFullYear(), dateOfEl.getMonth(), dateOfEl.getDate());
      const checkToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());

      if (checkDate < checkToday) {
        dayEl.classList.add('disabled');
      } else {
        // Today indicator
        if (checkDate.getTime() === checkToday.getTime()) {
          dayEl.classList.add('today');
        }

        // Highlight selected day
        if (selectedDate && checkDate.getTime() === selectedDate.getTime()) {
          dayEl.classList.add('selected');
        }

        dayEl.addEventListener('click', () => {
          selectedDate = dateOfEl;
          
          const formatted = `${monthNames[month]} ${day}, ${year}`;
          selectedDateDisplay.value = formatted;
          
          // Re-render days to highlight selected
          renderCalendar();
        });
      }

      daysGrid.appendChild(dayEl);
    }
  }

  // Month navigation links
  if (prevBtn) {
    prevBtn.addEventListener('click', () => {
      currentDate.setMonth(currentDate.getMonth() - 1);
      renderCalendar();
    });
  }

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      currentDate.setMonth(currentDate.getMonth() + 1);
      renderCalendar();
    });
  }

  // Slot Selection Event
  if (timeSlotsGrid) {
    const chips = timeSlotsGrid.querySelectorAll('.slot-chip');
    chips.forEach(chip => {
      chip.addEventListener('click', () => {
        chips.forEach(c => c.classList.remove('selected'));
        chip.classList.add('selected');
        selectedTimeSlot = chip.getAttribute('data-time');
      });
    });
  }

  // Form submit intercept
  bookingForm.addEventListener('submit', (e) => {
    e.preventDefault();

    if (!selectedDate) {
      alert("Please choose a date from the calendar on the right side.");
      return;
    }
    if (!selectedTimeSlot) {
      alert("Please select a time slot for your creative briefing.");
      return;
    }

    const clientName = document.getElementById('booking-client-name').value;
    const clientEmail = document.getElementById('booking-client-email').value;
    const clientDesc = document.getElementById('booking-client-desc').value;
    const dateFormatted = selectedDateDisplay.value;

    db.createQuery({
      name: clientName,
      email: clientEmail,
      query_type: 'booking',
      event_type: 'Creative Briefing',
      event_date: `${dateFormatted} at ${selectedTimeSlot}`,
      message: clientDesc
    }).catch(err => console.error("Failed to save booking query:", err));

    successDateTime.textContent = `${dateFormatted} at ${selectedTimeSlot}`;

    const submitTl = gsap.timeline();
    submitTl.to(bookingForm, {
      opacity: 0,
      y: -15,
      duration: 0.4,
      onComplete: () => {
        bookingForm.style.display = 'none';
        successContainer.style.display = 'flex';
      }
    });

    submitTl.fromTo(successContainer,
      { opacity: 0, y: 15 },
      { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }
    );
  });

  // Reset form to book another
  if (resetSchedulerBtn) {
    resetSchedulerBtn.addEventListener('click', () => {
      bookingForm.reset();
      selectedDate = null;
      selectedTimeSlot = null;
      selectedDateDisplay.value = "Please select a date on the calendar...";
      
      if (timeSlotsGrid) {
        timeSlotsGrid.querySelectorAll('.slot-chip').forEach(c => c.classList.remove('selected'));
      }

      const resetTl = gsap.timeline();
      resetTl.to(successContainer, {
        opacity: 0,
        y: 15,
        duration: 0.4,
        onComplete: () => {
          successContainer.style.display = 'none';
          bookingForm.style.display = 'block';
          bookingForm.style.opacity = '1';
          bookingForm.style.transform = 'translateY(0)';
          renderCalendar();
        }
      });
    });
  }

  renderCalendar();
}

function initServicesModal() {
  const serviceCards = document.querySelectorAll('.service-card');
  const modal = document.getElementById('service-detail-modal');
  const closeBtn = document.getElementById('service-modal-close');
  
  if (!modal || !closeBtn) return;

  const modalImg = document.getElementById('service-modal-img');
  const modalTitle = document.getElementById('service-modal-title');
  const modalNum = document.getElementById('service-modal-num');
  const modalDesc = document.getElementById('service-modal-desc');
  const modalTags = document.getElementById('service-modal-tags');
  const portfolioBtn = document.getElementById('service-modal-portfolio-btn');

  const serviceCategoryMapping = {
    'Web Dev & App Dev': 'Website Development',
    'Web Dev': 'Website Development',
    'Website Development': 'Website Development',
    'App Development': 'App Development',
    'Software Development': 'Software Development',
    'Video Editing': 'Video Editing',
    'Social Media Marketing': 'Social Media Marketing',
    'Graphics Design': 'Graphic Design',
    'Graphic Design': 'Graphic Design',
    'Photography': 'Photography',
    'Videography': 'Videography'
  };

  serviceCards.forEach(card => {
    // Add visual pointer cursor on mobile to show it is clickable
    card.style.cursor = 'pointer';
    
    card.addEventListener('click', () => {
      // Check if mobile view (width < 768px)
      if (window.innerWidth >= 768) {
        return;
      }

      // Populate details
      const imgEl = card.querySelector('.service-card-img');
      const titleEl = card.querySelector('.service-card-title');
      const numEl = card.querySelector('.service-card-num');
      const descEl = card.querySelector('.service-card-desc');
      const tagsList = card.querySelectorAll('.service-card-tag');

      const titleText = titleEl ? titleEl.textContent.trim() : '';
      if (modalImg) modalImg.src = imgEl ? imgEl.src : '';
      if (modalTitle) modalTitle.textContent = titleText;
      if (modalNum) modalNum.textContent = numEl ? numEl.textContent : '';
      if (modalDesc) modalDesc.textContent = descEl ? descEl.textContent : '';

      // Bind Visit Portfolio redirect link based on clicked service
      if (portfolioBtn) {
        const targetCategory = serviceCategoryMapping[titleText] || 'All';
        portfolioBtn.href = `/portfolio.html?category=${encodeURIComponent(targetCategory)}`;
      }

      if (modalTags) {
        modalTags.innerHTML = '';
        tagsList.forEach(tag => {
          const li = document.createElement('li');
          li.className = 'service-card-tag';
          li.style.fontSize = '0.72rem';
          li.style.fontWeight = '600';
          li.style.textTransform = 'uppercase';
          li.style.backgroundColor = 'var(--bg-secondary)';
          li.style.padding = '0.3rem 0.6rem';
          li.style.borderRadius = '4px';
          li.textContent = tag.textContent;
          modalTags.appendChild(li);
        });
      }

      // Open Modal and Lock body scrolling
      modal.style.display = 'flex';
      document.body.classList.add('lightbox-active');
      if (window.lenis) window.lenis.stop();
      setTimeout(() => {
        modal.style.opacity = '1';
        modal.style.pointerEvents = 'auto';
        const content = modal.querySelector('.service-modal-content');
        if (content) content.style.transform = 'scale(1)';
      }, 50);
    });
  });

  const closeModal = () => {
    modal.style.opacity = '0';
    modal.style.pointerEvents = 'none';
    const content = modal.querySelector('.service-modal-content');
    if (content) content.style.transform = 'scale(0.9)';
    document.body.classList.remove('lightbox-active');
    if (window.lenis) window.lenis.start();
    setTimeout(() => {
      modal.style.display = 'none';
    }, 400);
  };

  closeBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      closeModal();
    }
  });
}

function initAboutAccordion() {
  const items = document.querySelectorAll('.about-accordion-item');
  items.forEach(item => {
    const trigger = item.querySelector('.about-accordion-trigger');
    const content = item.querySelector('.about-accordion-content');
    const icon = item.querySelector('.about-accordion-icon');

    if (!trigger || !content) return;

    trigger.addEventListener('click', () => {
      const isActive = item.classList.contains('active');

      // Close all other items
      items.forEach(otherItem => {
        if (otherItem !== item && otherItem.classList.contains('active')) {
          otherItem.classList.remove('active');
          const otherContent = otherItem.querySelector('.about-accordion-content');
          const otherIcon = otherItem.querySelector('.about-accordion-icon');
          if (otherContent) {
            otherContent.style.maxHeight = '0';
            otherContent.style.paddingBottom = '0';
          }
          if (otherIcon) {
            otherIcon.style.transform = 'rotate(0deg)';
          }
          otherItem.style.background = 'rgba(18, 18, 18, 0.02)';
          otherItem.style.borderColor = 'rgba(18, 18, 18, 0.08)';
        }
      });

      // Toggle current item
      if (isActive) {
        item.classList.remove('active');
        content.style.maxHeight = '0';
        content.style.paddingBottom = '0';
        if (icon) icon.style.transform = 'rotate(0deg)';
        item.style.background = 'rgba(18, 18, 18, 0.02)';
        item.style.borderColor = 'rgba(18, 18, 18, 0.08)';
      } else {
        item.classList.add('active');
        content.style.maxHeight = content.scrollHeight + 'px';
        content.style.paddingBottom = '1.2rem';
        if (icon) icon.style.transform = 'rotate(180deg)';
        item.style.background = 'rgba(18, 18, 18, 0.04)';
        item.style.borderColor = 'rgba(18, 18, 18, 0.15)';
      }
    });
  });

  // Calculate and set initial height for the pre-opened active item
  const firstActive = document.querySelector('.about-accordion-item.active');
  if (firstActive) {
    const firstContent = firstActive.querySelector('.about-accordion-content');
    if (firstContent) {
      firstContent.style.maxHeight = firstContent.scrollHeight + 'px';
      firstContent.style.paddingBottom = '1.2rem';
    }
  }
}

function initFeaturedSliderDrag() {
  const slider = document.getElementById('featured-slider-wrapper');
  if (!slider) return;

  let isDown = false;
  let isHovered = false;
  let startX;
  let scrollLeft;
  let autoplaySpeed = 0.8; // pixels per frame
  let animationId = null;
  let resumeTimeout = null;

  function startAutoplay() {
    if (animationId) return;
    
    function step() {
      if (!isDown) {
        slider.scrollLeft += autoplaySpeed;
        
        // Loop back to start if reached the end
        const maxScroll = slider.scrollWidth - slider.clientWidth;
        if (slider.scrollLeft >= maxScroll - 1) {
          slider.scrollLeft = 0;
        }
      }
      animationId = requestAnimationFrame(step);
    }
    animationId = requestAnimationFrame(step);
  }

  function stopAutoplay() {
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }
  }

  function requestResume() {
    if (resumeTimeout) clearTimeout(resumeTimeout);
    resumeTimeout = setTimeout(() => {
      startAutoplay();
    }, 1500); // Resume autoplay after 1.5s of no interaction
  }

  slider.addEventListener('mousedown', (e) => {
    isDown = true;
    stopAutoplay();
    slider.classList.add('active');
    startX = e.pageX - slider.offsetLeft;
    scrollLeft = slider.scrollLeft;
  });

  slider.addEventListener('mouseleave', () => {
    isDown = false;
    slider.classList.remove('active');
    requestResume();
  });

  slider.addEventListener('mouseup', () => {
    isDown = false;
    slider.classList.remove('active');
    requestResume();
  });

  slider.addEventListener('mousemove', (e) => {
    if (!isDown) return;
    e.preventDefault();
    const x = e.pageX - slider.offsetLeft;
    const walk = (x - startX) * 1.5;
    slider.scrollLeft = scrollLeft - walk;
  });

  // Touch events for mobile autoplay management
  slider.addEventListener('touchstart', () => {
    isDown = true;
    stopAutoplay();
  }, { passive: true });

  slider.addEventListener('touchend', () => {
    isDown = false;
    requestResume();
  }, { passive: true });

  // Initial start
  startAutoplay();
}

function initUgcSliderDrag() {
  const slider = document.getElementById('ugc-slider-wrapper');
  if (!slider) return;

  let isDown = false;
  let isHovered = false;
  let startX;
  let scrollLeft;
  let autoplaySpeed = 0.8; // pixels per frame
  let animationId = null;
  let resumeTimeout = null;

  function startAutoplay() {
    if (animationId) return;
    
    function step() {
      if (!isDown) {
        slider.scrollLeft += autoplaySpeed;
        
        // Loop back to start if reached the end
        const maxScroll = slider.scrollWidth - slider.clientWidth;
        if (slider.scrollLeft >= maxScroll - 1) {
          slider.scrollLeft = 0;
        }
      }
      animationId = requestAnimationFrame(step);
    }
    animationId = requestAnimationFrame(step);
  }

  function stopAutoplay() {
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }
  }

  function requestResume() {
    if (resumeTimeout) clearTimeout(resumeTimeout);
    resumeTimeout = setTimeout(() => {
      startAutoplay();
    }, 1500); // Resume autoplay after 1.5s of no interaction
  }

  slider.addEventListener('mousedown', (e) => {
    isDown = true;
    stopAutoplay();
    slider.classList.add('active');
    startX = e.pageX - slider.offsetLeft;
    scrollLeft = slider.scrollLeft;
  });

  slider.addEventListener('mouseleave', () => {
    isDown = false;
    slider.classList.remove('active');
    requestResume();
  });

  slider.addEventListener('mouseup', () => {
    isDown = false;
    slider.classList.remove('active');
    requestResume();
  });

  slider.addEventListener('mousemove', (e) => {
    if (!isDown) return;
    e.preventDefault();
    const x = e.pageX - slider.offsetLeft;
    const walk = (x - startX) * 1.5;
    slider.scrollLeft = scrollLeft - walk;
  });

  // Touch events for mobile autoplay management
  slider.addEventListener('touchstart', () => {
    isDown = true;
    stopAutoplay();
  }, { passive: true });

  slider.addEventListener('touchend', () => {
    isDown = false;
    requestResume();
  }, { passive: true });

  // Initial start
  startAutoplay();
}

// Bootstrapping
window.addEventListener('DOMContentLoaded', () => {
  initPage('home');
  renderHomeContent().then(() => {
    initHomeAnimations();
    initContactForm();
    initAppointmentScheduler();
    initServicesModal();
    initAboutAccordion();
    initFeaturedSliderDrag();
    initUgcSliderDrag();
    initPricingSection();
  });
});

function initPricingSection() {
  const tabButtons = document.querySelectorAll('.pricing-tab-btn');
  const tabContents = document.querySelectorAll('.pricing-tab-content');

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.getAttribute('data-tab');
      
      // Update buttons active class
      tabButtons.forEach(b => {
        b.classList.remove('active');
        b.style.background = 'transparent';
        b.style.color = 'var(--text-secondary)';
      });
      btn.classList.add('active');
      btn.style.background = 'var(--text-primary)';
      btn.style.color = '#ffffff';

      // Toggle content panel
      tabContents.forEach(content => {
        if (content.id === tabId) {
          content.style.display = 'grid';
          // Fade-in animation using GSAP
          gsap.fromTo(content, 
            { opacity: 0, y: 15 },
            { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }
          );
        } else {
          content.style.display = 'none';
        }
      });
    });
  });

  // CTA button triggers
  const ctaButtons = document.querySelectorAll('.btn-pricing-cta');
  ctaButtons.forEach(button => {
    button.addEventListener('click', () => {
      const planName = button.getAttribute('data-plan');
      
      // Pre-fill booking scheduler goals text
      const descTextarea = document.getElementById('booking-client-desc');
      if (descTextarea) {
        descTextarea.value = `Hi Growlix! I am interested in the "${planName}" and would like to schedule an appointment to discuss this further.`;
        descTextarea.dispatchEvent(new Event('input'));
      }

      // Check relevant checkbox in the contact form
      if (planName.toLowerCase().includes('website')) {
        const cb = document.querySelector('input[name="interest"][value="Web Dev / App Dev"]');
        if (cb) cb.checked = true;
      } else if (planName.toLowerCase().includes('app')) {
        const cb = document.querySelector('input[name="interest"][value="Web Dev / App Dev"]');
        if (cb) cb.checked = true;
      } else if (planName.toLowerCase().includes('smm')) {
        const cb = document.querySelector('input[name="interest"][value="Social Media Marketing"]');
        if (cb) cb.checked = true;
      } else if (planName.toLowerCase().includes('wedding') || planName.toLowerCase().includes('reels') || planName.toLowerCase().includes('editing')) {
        const cb = document.querySelector('input[name="interest"][value="Video Editing"]');
        if (cb) cb.checked = true;
      }

      // Scroll smoothly to appointment booking scheduler
      const bookingSection = document.getElementById('booking');
      if (bookingSection) {
        if (window.lenis) {
          window.lenis.scrollTo(bookingSection);
        } else {
          bookingSection.scrollIntoView({ behavior: 'smooth' });
        }
      }
    });
  });
}

function resolveProjectThumbnail(project) {
  let thumb = project.thumbnail || '';
  if (!thumb || thumb.startsWith('/src/assets/') || thumb.includes('image.thum.io')) {
    if (project.videoUrl) {
      const ytMatch = project.videoUrl.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|shorts\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i);
      if (ytMatch && ytMatch[1]) {
        return `https://img.youtube.com/vi/${ytMatch[1]}/maxresdefault.jpg`;
      }
    } else if (project.demoUrl) {
      let cleanUrl = project.demoUrl.trim();
      if (!/^https?:\/\//i.test(cleanUrl)) {
        cleanUrl = 'https://' + cleanUrl;
      }
      return `https://api.microlink.io/?url=${encodeURIComponent(cleanUrl)}&screenshot=true&embed=screenshot.url`;
    }
    return '';
  }
  return thumb;
}

function getInstagramEmbedUrl(url) {
  if (!url) return '';
  let cleanUrl = url.trim();
  const match = cleanUrl.match(/instagram\.com\/(?:p|reel|reels)\/([^/?#]+)/i);
  if (match && match[1]) {
    return `https://www.instagram.com/p/${match[1]}/embed/`;
  }
  if (cleanUrl.includes('instagram.com')) {
    let normalized = cleanUrl;
    if (!normalized.endsWith('/')) normalized += '/';
    return normalized + 'embed/';
  }
  return cleanUrl;
}
