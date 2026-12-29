---
layout: blogpost
title: "Compute What Is Known, Discover What Isn't"
date: 2026-12-27
description: "A first post, and a bet: computing, intelligence, and discovery are turning into one loop. This blog is my notebook for learning how to close it."
cover: /assets/img/blog/compute-discover.jpg
cover_alt: "A sheet of aged paper printed with a table of computed and measured bond lengths lies on a dark ground of thin concentric rings. A large red disc rests on the edge of the sheet."
logo: /assets/img/blog/compute-discover-logo.svg
logo_alt: "Compute, discover"
related_posts: false
---

<img src="{{ page.cover | relative_url }}" alt="{{ page.cover_alt | escape }}" style="width: 100%; border-radius: 8px; margin-bottom: 1.5rem">

**TL;DR:** I'm starting a blog about one loop: compute, learn, discover.

Supercomputers are very good at answering questions we already know how to ask.

Hand one a Hamiltonian, a mesh, and enough node-hours, and it hands back a number. Most of the papers I have worked on are about getting that number sooner. I like this work. Making a machine go fast is one of the few places in research where you can be unambiguously right.

But a faster answer to a known question is still an answer to a known question.

## The machine gets an opinion

Intelligence changes that. A learned model stands in for the expensive part of a calculation. An agent decides which calculation is worth running next. The machine stops only executing the plan and starts helping to write it.

It is the part I find most exciting, and the part I trust least. A wrong simulation usually fails loudly. A wrong model is fluent about it.

## One loop

Computing is the scale. Intelligence is the judgment. Discovery is the point.

Discovery is also the odd one out. You can benchmark a kernel and evaluate a model, but you cannot write a test for something nobody knows yet. That is why it is the target.

## The fourth word

Learning.

Machines learn from data. I learn by reading, building, and being wrong. Papers keep the result and throw away the process. This blog keeps the process.

Some of it will be wrong. Being corrected is faster than being careful.

> Don't just compute what is known.<br>
> _Discover what has never been known._
