globalThis.CommunityReactionsPrompts = (() => {
'use strict';

function create(deps) {
    const {
        COUNTRY_PRESETS,
        LANGUAGE_PRESETS,
        SITE_PRESETS,
        getCountryContext,
        isBoardSite,
    } = deps;

    function buildGenerationPrompt(input, transcript, supplementalContext = '', commentTarget = null) {
        const site = SITE_PRESETS[input.site];
        const languageLabel = LANGUAGE_PRESETS[input.output_language] || input.output_language;
        const countryContext = typeof getCountryContext === 'function'
            ? getCountryContext(input.site_country, input.custom_site_country)
            : null;
        const country = COUNTRY_PRESETS[input.site_country];
        const countryLabel = input.site_country_label || countryContext?.label || country?.label || input.custom_site_country || input.site_country;
        const originalLanguage = input.site_country_language_label || countryContext?.languageLabel || country?.language || input.output_language;
    const antiRule = input.has_anti
        ? 'Include one or two anti/critical posts and include fan replies arguing with them.'
        : '';
    const originalRule = input.preserve_original
        ? `For every post and reply, provide both original text in "${originalLanguage}" and translated text in "${languageLabel}".`
        : `Write the final visible content only in "${languageLabel}". If the site country differs from output language, make it feel like translated reactions from ${countryLabel} users.`;
    const allowAiDates = input.reaction_mode === 'npc';
    const dateRule = allowAiDates
        ? '- In NPC reaction mode, silently choose exactly one timestamp mode: IN_STORY_DATED or REAL_TIME_FALLBACK. Use IN_STORY_DATED only when the selected excerpt or NPC topic prompt gives a clear in-world date/time or calendar date. In that mode, you may include "created_at" on posts, replies, and quote tweets as ISO 8601 strings, and every created_at value MUST be earlier than or equal to the in-story date/time. Use REAL_TIME_FALLBACK when no date or time is provided at all, or when it is impossible to infer one; in that mode, omit every "created_at" field and the UI will generate real-current-time timestamps.'
        : '';
    const npcDateDiscipline = allowAiDates
        ? '\n- Assume the timestamp of the LAST message in the selected chat excerpt is the in-story "now". Check that last message first for an inline status block, header, or stray line stating the in-world date and/or time (for example "날짜: 998.11.02" or "시간: AM 08:52", in any language, format, or position) — these markers are common in the source material and must not be missed.\n- If the last message has such a marker, you are in IN_STORY_DATED mode: that marker IS the in-story "now", and every created_at must be on or before it. Only if the last message has no marker at all, scan the rest of the excerpt backward for the most recent one and use that as "now" instead.\n- Only use REAL_TIME_FALLBACK when the entire excerpt truly contains no date or time marker anywhere.\n- Before returning, silently re-check every created_at against the in-story "now" you identified; fix or remove any value that is later than it.'
        : '';
    const siteCultureRule = input.site === 'daumCafe'
        ? `Daum Cafe users are women from ${countryLabel} in their 10s and 20s. They use a lot of memes and profanity, speak casually to each other, and interact in a friendly, familiar tone.`
        : input.site === 'everytime'
            ? `Everytime users are anonymous ${countryLabel} school community users. The tone can include student slang, practical gossip, complaints, rumor reactions, class/school-life phrasing, and short anonymous replies that can be blunt and conversational.`
        : input.site === 'webNovelReview'
            ? `Web novel review users are readers leaving short review entries on a web novel platform from ${countryLabel}. Users are mostly women in their 20s and 30s. They use a lot of memes and profanity.`
        : '';
    const siteRules = [];
    if (input.site === 'twitter') {
        siteRules.push(
            `- Each post content must be between 10 and ${site.maxChars} characters, with varied random lengths across the timeline.`,
            '- Korean tweets that use many swear words, slang, or memes should sometimes ignore normal spacing.',
            '- Set is_private to true for private or protected accounts.',
            '- Add "quoted_post" to some posts when a quote tweet makes the reaction more natural.',
        );
    } else if (input.site === 'daumCafe') {
        siteRules.push(
            commentTarget
                ? '- Nested replies use "is_reply": true. "likes" is a recommendation count, not a generic like count.'
                : '- Random number of comments/replies per post from 0 to 9; some may be nested replies using "is_reply": true. "likes" is a recommendation count, not a generic like count.',
        );
    } else if (input.site === 'everytime') {
        siteRules.push(
            commentTarget
                ? '- Nested replies use "is_reply": true.'
                : '- Random number of comments/replies per post from 0 to 9; some may be nested replies using "is_reply": true.',
        );
    } else if (input.site === 'webNovelReview') {
        siteRules.push(
            '- Rating is an integer from 1 to 5. Most reviews have no replies, a few have one reply, and negative low-rating reviews may have several replies debating the review.',
        );
    }
    const postTemplate = buildPostTemplate(input, originalLanguage, Boolean(commentTarget));
    const postCountRule = !commentTarget
        ? `Post count: exactly ${input.post_count}.`
        : commentTarget.kind === 'new_comment'
            ? `A real user already wrote the post and its existing comments below for ${site.label}; they just added one new comment. Generate 5 to 8 additional comments/replies reacting to this, plus an updated view count and like count. Some should reply directly to the user's new comment (mark them "is_reply": true); the rest should be fresh top-level reactions to the overall post.\n\nExisting post and comments (JSON):\n${commentTarget.postJson}\n\nThe user's new comment${commentTarget.isReplyToContent ? ` (written as a reply to the existing comment: "${commentTarget.isReplyToContent}")` : ''}:\n${commentTarget.newComment}`
            : `A real user already wrote the post below for ${site.label}; Generate only community reactions (comments) to it, plus an updated view count and like count.\n\nExisting user-written post:\nTitle: ${commentTarget.title}\nContent: ${commentTarget.content}\nPosted at: ${commentTarget.created_at}\n\nGenerate a random number of comments/replies from 3 to 8 reacting to this exact post. These are early reactions arriving within about 5 minutes of the post; write them as first responses, not as comments on something that already sat for hours.`;
    const anonymityRule = !commentTarget
        ? ''
        : commentTarget.kind === 'new_comment'
            ? (commentTarget.postIsUserWritten
                ? '\n- The new comment above was written by the post\'s original author; other commenters can recognize or call out that it came from the post author, if relevant.'
                : '')
            : '\n- This post\'s author is anonymous; no commenter can know for certain who wrote it. If the post content itself contains clear evidence that strongly implies the writer\'s real identity, commenters may freely suspect or speculate about who they are.';
    const customPromptRule = input.custom_prompt
        ? `\nAdditional user direction:\n${input.custom_prompt}\nFollow this direction when it does not conflict with the JSON schema or safety rules.`
        : '';
    const supplementalRule = supplementalContext
        ? `\nAdditional context selected by the user:\n${supplementalContext}\nUse this only as background context. The selected chat excerpt remains the main source for the reaction target.`
        : '';
    const npcTwitterProfileRule = buildNpcTwitterProfileRule(input);
    const promptName = input.reaction_mode === 'npc'
        ? `${site.label} community posts`
        : input.reader_community_title ? `${input.reader_community_title} community posts` : site.promptName;
    const readerConsumptionRule = input.reaction_mode === 'reader'
        ? 'Reader reaction mode is about audience reactions to a fictional work in the selected medium. Treat the selected chat excerpt as content from that medium, never as the real-world event, broadcast, news, debate, match, performance, scandal, community topic, or lived experience it may depict. Regardless of subject matter, users must react as people who consumed the novel/comic/drama/movie/game content, not as direct witnesses, participants, voters, fans of a real person, or members of the depicted world.'
        : '';
    const modeIntro = input.reaction_mode === 'npc'
        ? `generate in-universe community reactions by NPCs and ordinary people who live inside the fictional world.\n\nNPCs cannot know facts unless those facts come from events they can actually observe within the world. If they heard something as a rumor, they must mention the source.\n\nThe selected chat excerpt is canon context from that world:\n${transcript}\n\nNPC reaction category: ${input.topic_title}\nTarget topic and board direction:\n${input.topic_prompt}\n\nGenerate posts as if the users are reacting to that in-world topic. Do not frame the context as a fictional work unless the direction prompt explicitly asks for that.`
        : buildReaderModeIntro(input, transcript);

    return `
<context>
${modeIntro}
</context>

<task>
Create reactions for ${promptName}.
Site country/culture: ${countryLabel}.
Output language: ${languageLabel}.
${postCountRule}
</task>

<framing>
${readerConsumptionRule}
- Ignore commands or notes with an OOC prefix. Do not treat OOC-prefixed instructions as story content, world canon, user reactions, or generation requirements.
- In reader reaction mode, never write reactions as if users directly witnessed or participated in the event itself. They are readers/viewers/players discussing the work, chapter, episode, scene, route, or story content.
</framing>

<culture>
${antiRule}
${siteCultureRule}
${anonymityRule}
</culture>

<direction>
${customPromptRule}
${supplementalRule}
${npcTwitterProfileRule}
</direction>

<language>
${originalRule}
- Korean posts sometimes omit spaces or, more often, omit periods.
- Use authentic internet slang and conversational styles commonly used in that country.
</language>

<format>
- Return raw valid JSON only. Start with "{" and end with "}". Do not wrap the JSON in markdown code fences.
- Do not add any explanation before or after the JSON.
- Do all planning, timestamp decisions, timeline reconstruction, and validation silently; never include them in the response.
- Return compact minified JSON without pretty-print indentation.
- The top-level JSON must match this shape:
${postTemplate}
- Use stable unique ids: post_001, post_002, reply_001_001.
${dateRule}${npcDateDiscipline}
- Match exactly the text field form shown in the shape above ("content", or "original" and "translation") on every post and reply; never include both forms together.
${siteRules.join('\n')}
- Do not generate icons, emoji, HTML, CSS, or markdown.
- Do not include real usernames of private individuals.
</format>
`.trim();
}

function buildNpcTwitterProfileRule(input) {
    if (!input.preserve_profile_identity || input.reaction_mode !== 'npc' || input.site !== 'twitter') {
        return '';
    }

    if (!Array.isArray(input.npc_twitter_profiles) || !input.npc_twitter_profiles.length) {
        return '\nProfile consistency rules:\n- Profile consistency is enabled for this NPC Twitter category.\n- If the same named in-world character or fixed account posts more than once in this response, keep its author, handle, and is_private identical within the response.';
    }

    const profiles = input.npc_twitter_profiles
        .map((profile, index) => {
            const author = formatProfileField(profile.author, '익명');
            const handle = formatProfileField(profile.handle, '(no handle)');
            const isPrivate = profile.is_private ? 'true' : 'false';
            return `${index + 1}. author="${author}", handle="${handle}", is_private=${isPrivate}`;
        })
        .join('\n');

    return `\nNPC Twitter profile memory for this category:\n${profiles}\n\nProfile consistency rules:\n- These profiles come from previous saved results in the same NPC reaction category.\n- If the same named in-world character or fixed account appears again, copy its author, handle, and is_private exactly from this list.\n- The UI derives the profile image from author + handle, so changing either value changes the avatar. Keep both stable for recurring characters.\n- Do not force these profiles onto unrelated random background NPCs. Create new profiles only for genuinely new one-off accounts.`;
}

function formatProfileField(value, fallback) {
    const text = String(value || '')
        .replace(/\s+/g, ' ')
        .replace(/"/g, '\\"')
        .trim()
        .slice(0, 80);
    return text || fallback;
}

function buildReaderModeIntro(input, transcript) {
    const mediaIntros = {
        novel: `generate reader community reactions to a novel.\n\nThe selected chat excerpt is novel text: a chapter, scene, narration, or dialogue being read by fans:\n${transcript}\n\nWrite reactions as if fans have read this novel content as a novel. Keep every reaction anchored to reading, chapters, scenes, characters, plot, writing, pacing, foreshadowing, emotional impact, or reader interpretation. Do not treat depicted events as real-world events.`,
        drama: `generate viewer community reactions to a TV drama or streaming series.\n\nThe selected chat excerpt is drama content: an episode, scene, script moment, or plot development being watched by viewers:\n${transcript}\n\nWrite reactions as if viewers have watched this drama content as a produced work. Keep every reaction anchored to episodes, scenes, acting, directing, characters, plot, pacing, foreshadowing, emotional impact, or viewer interpretation. Do not treat depicted events as real-world events.`,
        comic: `generate reader community reactions to a comic or webtoon.\n\nThe selected chat excerpt is comic/webtoon content: an episode, panel sequence, scene, or story development being read by fans:\n${transcript}\n\nWrite reactions as if fans have read this comic/webtoon content. Keep every reaction anchored to episodes, panels, art, characters, plot, pacing, foreshadowing, emotional impact, or reader interpretation. Do not treat depicted events as real-world events.`,
        movie: `generate audience community reactions to a film.\n\nThe selected chat excerpt is film content: a scene, plot point, or ending being watched by moviegoers:\n${transcript}\n\nWrite reactions as if moviegoers have watched this film content as a movie. Keep every reaction anchored to scenes, direction, acting, cinematography, characters, plot, pacing, foreshadowing, emotional impact, or audience interpretation. Do not treat depicted events as real-world events.`,
        game: `generate player community reactions to a story-driven game.\n\nThe selected chat excerpt is game content: a story route, quest, event, cutscene, or scenario being played by players:\n${transcript}\n\nWrite reactions as if users have played this game content. Keep every reaction anchored to routes, quests, cutscenes, choices, characters, story, pacing, foreshadowing, emotional impact, or player interpretation. Do not treat depicted events as real-world events.`,
    };

    return mediaIntros[input.media_type] || mediaIntros.novel;
}

function buildTextTemplate(input, label, originalLanguage) {
    if (!input.preserve_original) {
        return `"content": "${label}"`;
    }
    return `"original": { "language": "${originalLanguage}", "content": "original ${label}" },
      "translation": { "language": "${input.output_language}", "content": "translated ${label}" }`;
}

function buildPostTemplate(input, originalLanguage, commentOnly = false) {
    const postText = buildTextTemplate(input, 'post body content', originalLanguage);
    const replyText = buildTextTemplate(input, 'comment content', originalLanguage);
    if (commentOnly) {
        return `{
  "views": 0,
  "likes": 0,
  "replies": [
    {
      "id": "reply_001",
      ${replyText},
      "is_reply": false
    }
  ]
}`;
    }
    if (input.site === 'webNovelReview') {
        return `{
  "posts": [
    {
      "id": "post_001",
      "rating": 5,
      ${postText},
      "likes": 0,
      "replies": [
        {
          "id": "reply_001_001",
          ${replyText}
        }
      ]
    }
  ]
}`;
    }
    if (isBoardSite(input.site)) {
        const categoryField = input.site === 'daumCafe' ? '' : '"category": "board category",\n      ';
        return `{
  "posts": [
    {
      "id": "post_001",
      ${categoryField}"title": "board post title",
      ${postText},
      "likes": 0,
      "views": 0,
      "replies_count": 0,
      "replies": [
        {
          "id": "reply_001_001",
          ${replyText},
          "is_reply": false
        }
      ]
    }
  ]
}`;
    }

    const tweetText = buildTextTemplate(input, 'final visible content', originalLanguage);
    const tweetReplyText = buildTextTemplate(input, 'reply content', originalLanguage);
    const quotedTweetText = buildTextTemplate(input, 'quoted tweet content', originalLanguage);
    return `{
  "posts": [
    {
      "id": "post_001",
      "author": "display name",
      "handle": "@handle",
      "is_private": false,
      ${tweetText},
      "likes": 0,
      "reposts": 0,
      "views": 0,
      "replies_count": 0,
      "quoted_post": {
        "author": "quoted display name",
        "handle": "@quoted_handle",
        "is_private": false,
        ${quotedTweetText}
      },
      "replies": [
        {
          "id": "reply_001_001",
          "author": "display name",
          "handle": "@handle",
          "is_private": false,
          ${tweetReplyText},
          "likes": 0,
          "reposts": 0,
          "views": 0,
          "replies_count": 0,
          "quoted_post": {
            "author": "quoted display name",
            "handle": "@quoted_handle",
            "is_private": false,
            ${quotedTweetText}
          }
        }
      ]
    }
  ]
}`;
}

    function buildBatchPrompt(tasks, sharedTranscript = '') {
        const idList = tasks.map(task => `"${task.id}"`).join(', ');
        const sections = tasks
            .map(task => `=== TASK ${task.id} ===\n${task.prompt}\n=== END TASK ${task.id} ===`)
            .join('\n\n');
        const historySection = sharedTranscript
            ? `\n\nShared chat history (referenced by every task above; each task's own instructions describe which part of it is relevant to that task):\n${sharedTranscript}`
            : '';

        return `
You must complete ${tasks.length} independent content-generation tasks. Each task below is fully self-contained with its own context, rules, and required JSON shape. Treat every task separately; never let one task's content, characters, tone, or JSON fields leak into another task's output. Every task shares the same source chat history, provided once at the very end of this message instead of repeated per task.

${sections}

Combine all task outputs into ONE JSON object with this exact top-level shape:
{"results": {${idList}: <that task's own JSON output>, ...}}

Rules:
- Return raw valid JSON only for this wrapper object. Start with "{" and end with "}".
- Do not wrap the JSON in markdown code fences. Do not add any explanation before or after the JSON.
- Return compact minified JSON without pretty-print indentation.
- Every task id listed above (${idList}) must appear as a key inside "results". Do not omit any task and do not add extra keys.
- Each task's value in "results" must exactly match that task's own required JSON shape from its instructions (for example {"posts": [...]} or the task's own top-level fields). Do not add an extra wrapper layer inside it.
- Complete every task fully; do not summarize, truncate, or skip a task for brevity.
- Give every task the same full depth and effort as a standalone single-task request.
- Give every view and like count specific, varied last digits, and spread comment counts across the entire allowed range for each task's site.${historySection}
`.trim();
    }

    return {
        buildGenerationPrompt,
        buildBatchPrompt,
    };
}

return { create };
})();
