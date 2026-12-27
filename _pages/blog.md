---
layout: default
permalink: /blog/
title: blog
nav: true
nav_order: 1
pagination:
  enabled: true
  collection: posts
  permalink: /page/:num/
  per_page: 10
  sort_field: date
  sort_reverse: true
  trail:
    before: 1 # The number of links before the current page
    after: 3 # The number of links after the current page
---

<style>
  .blog-index .blog-hero {
    margin-bottom: 2.5rem;
  }
  .blog-index .blog-hero h1 {
    font-size: 2.9rem;
    font-weight: 600;
    line-height: 1.1;
    margin: 0 0 1rem;
  }
  .blog-index .blog-lede {
    color: var(--global-text-color-light);
    font-size: 1.125rem;
    line-height: 1.6;
    margin: 0;
    max-width: 42rem;
  }
  .blog-index .blog-card {
    border-bottom: 1px solid var(--global-divider-color);
    display: grid;
    gap: 2.25rem;
    grid-template-columns: minmax(0, 31fr) minmax(0, 66fr);
    padding: 2.25rem 0;
  }
  .blog-index .blog-card:first-child {
    padding-top: 0;
  }
  .blog-index .blog-card:last-child {
    border-bottom: 0;
  }
  .blog-index .blog-card.no-cover {
    grid-template-columns: minmax(0, 1fr);
  }
  .blog-index .blog-card-fig {
    aspect-ratio: 8 / 5;
    background: var(--global-divider-color);
    border: 1px solid var(--global-divider-color);
    border-radius: 8px;
    display: block;
    overflow: hidden;
  }
  .blog-index .blog-card-fig img {
    display: block;
    height: 100%;
    object-fit: cover;
    transition: transform 0.4s ease;
    width: 100%;
  }
  .blog-index .blog-card-fig:hover img {
    transform: scale(1.03);
  }
  .blog-index .blog-card-meta {
    color: var(--global-text-color-light);
    font-size: 0.875rem;
    font-weight: 500;
    margin: 0 0 0.6rem;
  }
  .blog-index .blog-card-meta a {
    color: inherit;
    text-decoration: none;
  }
  .blog-index .blog-card-meta a:hover {
    color: var(--global-theme-color);
  }
  .blog-index .blog-card-title {
    font-size: 1.35rem;
    font-weight: 600;
    line-height: 1.3;
    margin: 0 0 0.6rem;
  }
  .blog-index .blog-card-title a {
    color: var(--global-text-color);
    text-decoration: none;
  }
  .blog-index .blog-card-title a:hover {
    color: var(--global-theme-color);
  }
  .blog-index .blog-card-excerpt {
    color: var(--global-text-color-light);
    line-height: 1.65;
    margin: 0 0 0.9rem;
  }
  .blog-index .blog-card-cta {
    font-size: 0.95rem;
    margin: 0;
  }
  .blog-index .blog-card-cta a {
    color: var(--global-theme-color);
    text-decoration: none;
  }
  .blog-index .blog-card-cta a:hover {
    text-decoration: underline;
  }
  .blog-index .blog-empty {
    color: var(--global-text-color-light);
  }
  @media (max-width: 640px) {
    .blog-index .blog-hero h1 {
      font-size: 2.3rem;
    }
    .blog-index .blog-card {
      gap: 1.1rem;
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>

<div class="post blog-index">

  <header class="blog-hero">
    <h1>{{ site.blog_name | default: "Blog" }}</h1>
    {% if site.blog_description %}
      <p class="blog-lede">{{ site.blog_description }}</p>
    {% endif %}
  </header>

{% if page.pagination.enabled %}
{% assign postlist = paginator.posts %}
{% else %}
{% assign postlist = site.posts %}
{% endif %}

{% if postlist.size > 0 %}

  <div class="blog-cards">
    {% for post in postlist %}
      {% if post.redirect == blank %}
        {% assign post_href = post.url | relative_url %}
        {% assign post_external = false %}
      {% elsif post.redirect contains '://' %}
        {% assign post_href = post.redirect %}
        {% assign post_external = true %}
      {% else %}
        {% assign post_href = post.redirect | relative_url %}
        {% assign post_external = false %}
      {% endif %}
      <article class="blog-card{% unless post.cover %} no-cover{% endunless %}">
        {% if post.cover %}
          <a
            class="blog-card-fig"
            href="{{ post_href }}"
            {% if post_external %}
              target="_blank" rel="noopener"
            {% endif %}
            tabindex="-1"
            aria-hidden="true"
          >
            <img src="{{ post.cover | relative_url }}" alt="{{ post.cover_alt | default: '' | escape }}" loading="lazy">
          </a>
        {% endif %}
        <div class="blog-card-body">
          <p class="blog-card-meta">
            <time datetime="{{ post.date | date_to_xmlschema }}">{{ post.date | date: '%B %-d, %Y' }}</time>
            {% if post.external_source %}
              &nbsp;&middot;&nbsp; {{ post.external_source }}
            {% endif %}
            {% for tag in post.tags %}
              &nbsp;&middot;&nbsp; <a href="{{ tag | slugify | prepend: '/blog/tag/' | relative_url }}">{{ tag }}</a>
            {% endfor %}
          </p>
          <h2 class="blog-card-title">
            <a
              href="{{ post_href }}"
              {% if post_external %}
                target="_blank" rel="noopener"
              {% endif %}
            >
              {{- post.title -}}
            </a>
          </h2>
          {% if post.description %}
            <p class="blog-card-excerpt">{{ post.description }}</p>
          {% endif %}
          <p class="blog-card-cta">
            <a
              href="{{ post_href }}"
              {% if post_external %}
                target="_blank" rel="noopener"
              {% endif %}
            >Read post &rarr;</a>
          </p>
        </div>
      </article>
    {% endfor %}
  </div>

{% if page.pagination.enabled %}
{% include pagination.liquid %}
{% endif %}

{% else %}

  <p class="blog-empty">No posts yet.</p>

{% endif %}

</div>
