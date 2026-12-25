import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

@Injectable({ providedIn: 'root' })
export class SeoService {
  private title = inject(Title);
  private meta = inject(Meta);
  private doc = inject(DOCUMENT);

  set(title: string, description: string, jsonLd?: object) {
    this.title.setTitle(`${title} | Galerie des Parfums – رواق العطور`);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ property: 'og:title', content: title });
    this.meta.updateTag({ property: 'og:description', content: description });
    let script = this.doc.getElementById('json-ld') as HTMLScriptElement | null;
    if (jsonLd) {
      if (!script) {
        script = this.doc.createElement('script');
        script.id = 'json-ld';
        script.type = 'application/ld+json';
        this.doc.head.appendChild(script);
      }
      script.textContent = JSON.stringify(jsonLd);
    } else {
      script?.remove();
    }
  }
}
