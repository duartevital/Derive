# Project Vision

_Last updated: 2026-11-12_

## Context

This is a personal side project: built in spare time, hosted free now and self-hosted later, no budget beyond a domain. Success means a finished, good-looking thing you're proud of. Growth is not the goal.

## One sentence

An explorable map of creative works and the ideas they share, where every line between two things tells you why it is there.

## What it is

A graph you wander. Nodes are films, series, books, albums, games, and the concepts that tie them together (themes, moods, aesthetics, questions, movements). Edges are connections with a type, a short explanation, a strength, and a label saying where the connection came from: documented fact, AI inference, curator, or community.

You click something you know. Its neighbours appear. One of them is an album you have never heard of, linked by "alienation rendered as cold, beautiful texture". You click that. You keep going.

## What it is not

- Not a recommender. It never says "because you liked X". It has no user model in the first version.
- Not a metadata graph. Shared actors, directors and genres are facts shown in a side panel, not the reason to follow a line.
- Not a search engine. Search exists only to find a starting point.

## Principles

1. **The edge is the content.** A connection without a specific, checkable explanation does not ship. Most of the product's value sits in roughly 25 words per edge.
2. **Concepts are places, not tags.** "Existential dread" or "liminal space" is a node you can stand on and look around from. This is what makes cross-media jumps feel natural rather than random.
3. **Honest provenance.** Fact, inference and opinion look different on screen. An AI-inferred edge says so.
4. **Small and dense beats large and thin.** 120 works with 600 good edges is a better product than 30,000 works with nearest-neighbour lines.
5. **Local views, not hairballs.** The user sees a neighbourhood of 15 to 40 nodes at a time. The "whole universe" is a backdrop, not a workspace.
6. **Surprise is budgeted.** Each node shows a mix: mostly close connections, plus one or two distant ones that cross medium or era.

## Who it is for

People who already enjoy following threads: readers of liner notes, Letterboxd list makers, TV Tropes wanderers, Wikipedia rabbit-hole people. Not someone who wants to be told what to watch tonight in under ten seconds. Several products already serve that person well (see COMPETITOR_ANALYSIS.md).

## What has to be true for this to work

- An LLM pipeline with human review can produce connections people judge both **true** and **interesting** at a rate high enough to curate from. This is unproven and is the first thing to test.
- A graph interface can stay legible and pleasant past the first three clicks. Most graph UIs fail here.
- People come back, or at least share trails. A wandering product with no return loop is a nice demo.

## Deliberately out of scope for now

Accounts, personal taste graphs, community contributions, voting, multimodal analysis, 3D, mobile-first design, and anything requiring a commercial data licence.
