export const frontend = new URL('../frontend/', import.meta.url);
export const contentFile = new URL('../backend/content.json', import.meta.url);

export const types = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.png': 'image/png',
  '.ttf': 'font/ttf',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
};

export const templateNames = ['index', 'hero', 'portfolio', 'films', 'services', 'studio', 'clients', 'about-intro', 'process', 'contact', 'project', 'catalogue', 'catalogue-promo'];
