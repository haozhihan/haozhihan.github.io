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
  .blog-index {
    max-width: 46rem;
  }
  .blog-index .blog-subtitle {
    color: var(--global-text-color-light);
    margin: 0;
  }
  .blog-index .blog-entries {
    list-style: none;
    margin: 0 0 2.5rem;
    padding: 0;
  }
  .blog-index .blog-entries > li {
    border-bottom: 1px solid var(--global-divider-color);
    padding: 1.6rem 0;
  }
  .blog-index .blog-entries > li:last-child {
    border-bottom: 0;
  }
  .blog-index .blog-entry-title {
    font-size: 1.35rem;
    font-weight: 600;
    line-height: 1.35;
    margin: 0 0 0.4rem;
  }
  .blog-index .blog-entry-title a {
    color: var(--global-text-color);
    text-decoration: none;
  }
  .blog-index .blog-entry-title a:hover {
    color: var(--global-theme-color);
  }
  .blog-index .blog-entry-summary {
    color: var(--global-text-color-light);
    margin: 0 0 0.5rem;
  }
  .blog-index .blog-entry-meta {
    color: var(--global-text-color-light);
    font-size: 0.875rem;
    margin: 0;
  }
  .blog-index .blog-entry-meta a {
    color: var(--global-theme-color);
    text-decoration: none;
  }
  .blog-index .blog-entry-meta a:hover {
    text-decoration: underline;
  }
  .blog-index .blog-empty {
    color: var(--global-text-color-light);
    padding: 1.6rem 0;
  }
</style>

<div class="post blog-index">

  <header class="post-header">
    <h1 class="post-title">{{ site.blog_name | default: "Blog" }}</h1>
    {% if site.blog_description %}
      <p class="blog-subtitle">{{ site.blog_description }}</p>
    {% endif %}
  </header>

{% if page.pagination.enabled %}
{% assign postlist = paginator.posts %}
{% else %}
{% assign postlist = site.posts %}
{% endif %}

{% if postlist.size > 0 %}

  <ul class="blog-entries">
    {% for post in postlist %}
      <li>
        <h2 class="blog-entry-title">
          {% if post.redirect == blank %}
            <a href="{{ post.url | relative_url }}">{{ post.title }}</a>
          {% elsif post.redirect contains '://' %}
            <a href="{{ post.redirect }}" target="_blank" rel="noopener">{{ post.title }}</a>
          {% else %}
            <a href="{{ post.redirect | relative_url }}">{{ post.title }}</a>
          {% endif %}
        </h2>
        {% if post.description %}
          <p class="blog-entry-summary">{{ post.description }}</p>
        {% endif %}
        <p class="blog-entry-meta">
          {{ post.date | date: '%b %-d, %Y' }}
          {% if post.external_source %}
            &nbsp;&middot;&nbsp; {{ post.external_source }}
          {% endif %}
          {% for tag in post.tags %}
            &nbsp;&middot;&nbsp; <a href="{{ tag | slugify | prepend: '/blog/tag/' | relative_url }}">{{ tag }}</a>
          {% endfor %}
        </p>
      </li>
    {% endfor %}
  </ul>

{% if page.pagination.enabled %}
{% include pagination.liquid %}
{% endif %}

{% else %}

  <p class="blog-empty">No posts yet.</p>

{% endif %}

</div>
