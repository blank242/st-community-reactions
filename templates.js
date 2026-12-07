globalThis.CommunityReactionsTemplates = (() => {
    'use strict';

    function create(deps) {
        const {
            ADD_OPTION_VALUE,
            APP_ORDER,
            APP_PRESETS,
            COUNTRY_PRESETS,
            DEFAULT_MAX_TOKENS,
            LANGUAGE_PRESETS,
            MEDIA_TYPES,
            NPC_SITE_KEYS,
            PHONE_APP_KEYS,
            PHONE_APP_PRESETS,
            REACTION_MODES,
            READER_SITE_KEYS,
            SITE_PRESETS,
            buildProfileOptions,
            createEmptyIndex,
            createMaskedReviewerId,
            escapeHtml,
            getCommunityOptions,
            getDefaultRange,
            getPostKey,
            getViewLabel,
            sanitizeId,
            state,
        } = deps;

        function renderInfoIcon(label, text) {
            const key = label.replace(/\s+/g, '-');
            return `
        <button class="crx-info-button" type="button" data-crx-help="${escapeHtml(key)}" aria-expanded="false" title="${escapeHtml(label)} 설명">i</button>
        <span class="crx-help-text" data-crx-help-text="${escapeHtml(key)}">${escapeHtml(text)}</span>
    `;
        }

        function renderOptions(entries, getLabel = value => value) {
            return entries.map(([value, label]) => `<option value="${escapeHtml(value)}">${escapeHtml(getLabel(label))}</option>`).join('');
        }

        function renderSiteOptions(siteKeys, valuePrefix = '') {
            return siteKeys.map(value => `<option value="${escapeHtml(`${valuePrefix}${value}`)}" data-site="${escapeHtml(value)}">${escapeHtml(SITE_PRESETS[value].label)}</option>`).join('');
        }

        function renderPhoneAppOptions() {
            return PHONE_APP_KEYS.map(value => `<option value="${escapeHtml(value)}">${escapeHtml(PHONE_APP_PRESETS[value].label)}</option>`).join('');
        }

        function getComposerOptions(context, index) {
            const siteOptions = renderSiteOptions(READER_SITE_KEYS, 'site:');
            const savedReaderOptions = (index.reader_communities || []).map(community => `<option value="custom:${escapeHtml(community.id)}" data-id="${escapeHtml(community.id)}" data-site="${escapeHtml(community.site)}">${escapeHtml(community.title)}</option>`).join('');
            const savedTopicOptions = (index.npc_topics || []).map(topic => `<option value="${escapeHtml(topic.id)}" data-site="${escapeHtml(topic.site)}" data-preserve-profile="${topic.preserve_profile_identity ? 'true' : 'false'}"${topic.is_default ? ' data-default="true"' : ''}>${escapeHtml(topic.title)}</option>`).join('');

            return {
                modeOptions: renderOptions(Object.entries(REACTION_MODES)),
                readerCommunityOptions: `${siteOptions}${savedReaderOptions}<option value="${ADD_OPTION_VALUE}">+ 추가하기</option>`,
                readerCommunitySiteOptions: renderSiteOptions(READER_SITE_KEYS),
                topicOptions: `${savedTopicOptions || '<option value="">등록된 카테고리 없음</option>'}<option value="${ADD_OPTION_VALUE}">+ 추가하기</option>`,
                npcSiteOptions: renderSiteOptions(NPC_SITE_KEYS),
                phoneAppOptions: renderPhoneAppOptions(),
                countryOptions: renderOptions(Object.entries(COUNTRY_PRESETS), country => country.label),
                langOptions: renderOptions(Object.entries(LANGUAGE_PRESETS)),
                mediaOptions: renderOptions(Object.entries(MEDIA_TYPES)),
                profileOptions: buildProfileOptions(context),
            };
        }

        function renderComposerHeader() {
            return `
        <div class="crx-header">
            <button id="crx-back-phone-home" class="crx-icon-button crx-back-home-button" type="button" aria-label="휴대폰 홈으로"><i class="fa-solid fa-chevron-left"></i></button>
            <div>
                <div class="crx-eyebrow">Community Reactions</div>
                <div class="crx-title">커뮤니티 반응 생성</div>
            </div>
        </div>
    `;
        }

        function renderBasicComposerHeader() {
            return `
        <div class="crx-header">
            <div>
                <div class="crx-eyebrow">Community Reactions</div>
                <div class="crx-title">커뮤니티 보기</div>
            </div>
            <div class="crx-header-actions">
                <button id="crx-basic-open-collection" class="crx-icon-button" type="button" aria-label="모아보기" title="모아보기"><i class="fa-solid fa-layer-group"></i></button>
                <button id="crx-basic-open-settings" class="crx-icon-button" type="button" aria-label="설정" title="설정"><i class="fa-solid fa-gear"></i></button>
                <button id="crx-close-composer" class="crx-icon-button" type="button" aria-label="닫기"><i class="fa-solid fa-xmark"></i></button>
            </div>
        </div>
    `;
        }

        function renderBasicComposerFooter() {
            return `
        <div class="crx-footer">
            <button id="crx-open-library" class="crx-secondary-button" type="button">커뮤니티 보기</button>
            <button id="crx-generate" class="crx-primary-button" type="button">생성하기</button>
        </div>
    `;
        }

        function renderReactionModeSection(modeOptions) {
            return `
        <div class="crx-section">
            <label class="crx-field-wrap">
                <span class="crx-label crx-label-with-info">
                    <span>반응 유형</span>
                    ${renderInfoIcon('반응유형', '독자 반응은 이 채팅을 소설, 드라마 등으로 가정하고 팬들의 반응을 보여줍니다. NPC 반응은 이야기 속 세계관에 인터넷이 있다는 가정으로 반응을 보여주며, 게시판 사용자가 누구인지는 자유롭게 설정할 수 있습니다.')}
                </span>
                <select id="crx-reaction-mode" class="crx-field">${modeOptions}</select>
            </label>
        </div>
    `;
        }

        function renderCommunityPickerSections(options) {
            return `
        <div id="crx-topic-section" class="crx-section is-hidden">
            <label id="crx-topic-row" class="crx-field-wrap">
                <span class="crx-label">NPC 반응 카테고리</span>
                <select id="crx-topic" class="crx-field">
                    ${options.topicOptions}
                </select>
            </label>
        </div>
        <div id="crx-reader-community-section" class="crx-section">
            <label id="crx-reader-community-row" class="crx-field-wrap">
                <span id="crx-reader-community-label" class="crx-label">커뮤니티</span>
                <select id="crx-reader-community" class="crx-field">
                    ${options.readerCommunityOptions}
                </select>
            </label>
        </div>
        <div id="crx-phone-app-section" class="crx-section is-hidden">
            <label id="crx-phone-app-row" class="crx-field-wrap">
                <span class="crx-label">어플리케이션</span>
                <select id="crx-phone-app" class="crx-field">
                    ${options.phoneAppOptions}
                </select>
            </label>
        </div>
    `;
        }

        function renderCommunityEditForms(options) {
            return `
        <div class="crx-section">
            <div id="crx-reader-community-form" class="crx-topic-form is-hidden">
                <label class="crx-field-wrap">
                    <span class="crx-label">커뮤니티 제목</span>
                    <input id="crx-reader-community-title" class="crx-field" type="text" placeholder="예: 야구팬 타임라인">
                </label>
                <label class="crx-field-wrap">
                    <span class="crx-label">기본 커뮤니티</span>
                    <select id="crx-reader-community-site" class="crx-field">${options.readerCommunitySiteOptions}</select>
                </label>
                <label class="crx-field-wrap crx-full-span">
                    <span class="crx-label">커뮤니티 프롬프트</span>
                    <textarea id="crx-reader-community-prompt" class="crx-field crx-textarea" placeholder="예: - 야구를 좋아하는 유저들로만 이루어진 타임라인.\n- 반드시 야구 이야기를 내용에 포함해라.\n- 욕설, 비속어를 많이 사용할 것."></textarea>
                </label>
                <div class="crx-topic-form-actions crx-full-span">
                    <button id="crx-save-reader-community" class="crx-primary-button" type="button">커뮤니티 추가</button>
                    <button id="crx-delete-reader-community" class="crx-secondary-button crx-danger" type="button">삭제하기</button>
                </div>
            </div>
            <div id="crx-topic-form" class="crx-topic-form is-hidden">
                <label class="crx-field-wrap">
                    <span class="crx-label">카테고리 제목</span>
                    <input id="crx-topic-title" class="crx-field" type="text" placeholder="예: 남주 학교 에브리타임">
                </label>
                <label class="crx-field-wrap">
                    <span class="crx-label">대상 게시판</span>
                    <select id="crx-topic-site" class="crx-field">${options.npcSiteOptions}</select>
                </label>
                <label id="crx-preserve-profile-identity-row" class="crx-check-row crx-full-span is-hidden">
                    <input id="crx-preserve-profile-identity" type="checkbox">
                    <span class="crx-check-text">
                        <span>동일인물 계정 유지하기</span>
                        ${renderInfoIcon('동일인물 계정 유지하기', '같은 사람의 계정일 경우 생성할 때마다 프로필 정보를 동일하게 유지합니다. 해제하면 매번 새로운 랜덤 프로필로 만들어집니다.')}
                    </span>
                </label>
                <label class="crx-field-wrap crx-full-span">
                    <span class="crx-label">카테고리 프롬프트</span>
                    <textarea id="crx-topic-prompt" class="crx-field crx-textarea" placeholder="예: 소설 속 남주인공과 같은 학교 학생들이 익명 게시판에서 사건을 두고 떠드는 반응"></textarea>
                </label>
                <div class="crx-topic-form-actions crx-full-span">
                    <button id="crx-save-topic" class="crx-primary-button" type="button">카테고리 추가</button>
                    <button id="crx-delete-topic" class="crx-secondary-button crx-danger" type="button">삭제하기</button>
                </div>
            </div>
        </div>
    `;
        }

        function renderMessageRangeSection(range) {
            return `
        <div class="crx-section crx-message-range">
            <span id="crx-message-range-label" class="crx-label">반응을 확인할 메시지는</span>
            <label class="crx-inline-field">
                <input id="crx-range-start" class="crx-field" type="number" min="1" max="${range.max}" value="${range.start}">
                <span>부터</span>
            </label>
            <span id="crx-range-start-preview" class="crx-message-preview"></span>
            <label class="crx-inline-field">
                <input id="crx-range-end" class="crx-field" type="number" min="1" max="${range.max}" value="${range.end}">
                <span>까지</span>
            </label>
            <span id="crx-range-end-preview" class="crx-message-preview"></span>
        </div>
    `;
        }

        function renderGenerationOptionsSection(options) {
            return `
        <div class="crx-section crx-options-grid">
            <label class="crx-field-wrap">
                <span class="crx-label crx-label-with-info">
                    <span id="crx-country-label">국가</span>
                    ${renderInfoIcon('국가', '해당 커뮤니티 유저들의 국적. 반응은 국가에 맞는 말투와 분위기로 생성됩니다.')}
                </span>
                <select id="crx-country" class="crx-field">${options.countryOptions}</select>
            </label>
            <label id="crx-custom-country-row" class="crx-field-wrap is-hidden">
                <span class="crx-label">국적 직접 입력</span>
                <input id="crx-custom-country" class="crx-field" type="text" maxlength="80" placeholder="예: 프랑스, 브라질, 미국">
            </label>
            <label class="crx-field-wrap">
                <span class="crx-label">출력 언어</span>
                <select id="crx-language" class="crx-field">${options.langOptions}</select>
            </label>
            <label id="crx-media-row" class="crx-field-wrap">
                <span class="crx-label">원작 매체</span>
                <select id="crx-media-type" class="crx-field">${options.mediaOptions}</select>
            </label>
            <label class="crx-field-wrap">
                <span class="crx-label">연결 프로필</span>
                <select id="crx-api-source" class="crx-field">${options.profileOptions}</select>
            </label>
            <label class="crx-field-wrap">
                <span class="crx-label">답변 최대 토큰 수</span>
                <input id="crx-max-tokens" class="crx-field" type="number" min="1000" max="64000" step="500" value="${DEFAULT_MAX_TOKENS}">
            </label>
        </div>
    `;
        }

        function renderPostCountSection() {
            return `
        <div class="crx-section">
            <div class="crx-field-wrap crx-range-field">
                <span id="crx-post-count-label" class="crx-label">게시글 수</span>
                <span id="crx-post-count-value" class="crx-muted"></span>
                <input id="crx-post-count" class="crx-range" type="range">
            </div>
        </div>
    `;
        }

        function renderComposerCheckOptions() {
            return `
        <div class="crx-section crx-check-grid">
            <label class="crx-check-row">
                <input id="crx-include-hidden" type="checkbox">
                <span class="crx-check-text">숨김 메시지 포함</span>
            </label>
            <label class="crx-check-row">
                <input id="crx-include-world-info" type="checkbox">
                <span class="crx-check-text">월드인포 포함</span>
            </label>
            <label class="crx-check-row">
                <input id="crx-include-character-card" type="checkbox">
                <span class="crx-check-text">캐릭터카드 포함</span>
            </label>
            <label class="crx-check-row">
                <input id="crx-has-anti" type="checkbox">
                <span class="crx-check-text">
                    <span>안티반응포함</span>
                    ${renderInfoIcon('안티반응포함', '작품을 비판, 비난하는 안티의 글도 포함. 팬들이 댓글로 싸울 수도 있습니다.')}
                </span>
            </label>
            <label id="crx-preserve-row" class="crx-check-row">
                <input id="crx-preserve-original" type="checkbox">
                <span class="crx-check-text">
                    <span>원문보존</span>
                    ${renderInfoIcon('원문보존', '국적과 출력 언어가 다를 경우, 원문과 번역을 모두 생성합니다. 내용이 두 배가 되므로 토큰을 많이 사용합니다.')}
                </span>
            </label>
        </div>
    `;
        }

        function renderCustomPromptSection() {
            return `
        <div id="crx-custom-prompt-section" class="crx-section">
            <label class="crx-field-wrap">
                <span class="crx-label">커스텀 프롬프트</span>
                <textarea id="crx-custom-prompt" class="crx-field crx-textarea" placeholder="말투나 게시판의 성격, 유저들의 성향을 적을 수 있어요."></textarea>
            </label>
        </div>
    `;
        }

        function renderComposerFooter() {
            return `
        <div class="crx-footer">
            <button id="crx-generate" class="crx-primary-button" type="button">생성하기</button>
        </div>
    `;
        }

        function buildComposerFrameHtml(context, index = createEmptyIndex('unknown')) {
            const range = getDefaultRange(context);
            const options = getComposerOptions(context, index);

            return `
        <div class="crx-phone-composer">
            ${renderComposerHeader()}
            <div class="crx-sheet">
                ${renderReactionModeSection(options.modeOptions)}
                ${renderCommunityPickerSections(options)}
                ${renderCommunityEditForms(options)}
                ${renderMessageRangeSection(range)}
                ${renderGenerationOptionsSection(options)}
                ${renderPostCountSection()}
                ${renderComposerCheckOptions()}
                ${renderCustomPromptSection()}
                ${renderComposerFooter()}
            </div>
        </div>
    `;
        }

        function buildBasicComposerHtml(context, index = createEmptyIndex('unknown')) {
            const range = getDefaultRange(context);
            const options = getComposerOptions(context, index);

            return `
        <div class="crx-popup">
            ${renderBasicComposerHeader()}
            <div class="crx-sheet">
                ${renderReactionModeSection(options.modeOptions)}
                ${renderCommunityPickerSections(options)}
                ${renderCommunityEditForms(options)}
                ${renderMessageRangeSection(range)}
                ${renderGenerationOptionsSection(options)}
                ${renderPostCountSection()}
                ${renderComposerCheckOptions()}
                ${renderCustomPromptSection()}
            </div>
            ${renderBasicComposerFooter()}
        </div>
    `;
        }

        function buildBasicViewerHtml(result, index) {
            const communityOptions = getCommunityOptions(index, state.activeAppKey).map(option => {
                return `<option value="${escapeHtml(option.key)}" ${option.key === state.activeViewKey ? 'selected' : ''}>${escapeHtml(option.label)}</option>`;
            }).join('');
            const site = getViewLabel(index, state.activeViewKey) || SITE_PRESETS[state.activeCommunity]?.label || state.activeCommunity;
            const canWritePost = ['daumCafe', 'everytime'].includes(state.activeCommunity);

            return `
        <div class="crx-popup crx-viewer">
            <div class="crx-header crx-app-header crx-app-header-${escapeHtml(state.activeCommunity)}">
                <button id="crx-basic-viewer-back" class="crx-icon-button crx-back-home-button" type="button" aria-label="뒤로가기"><i class="fa-solid fa-chevron-left"></i></button>
                <div class="crx-viewer-heading">
                    <div class="crx-eyebrow">${escapeHtml(site)}</div>
                    <select id="crx-community-select" class="crx-title-select" aria-label="커뮤니티 선택">${communityOptions}</select>
                </div>
                <div class="crx-header-actions">
                    ${renderAppHeaderDecorativeIcon(state.activeCommunity)}
                    <button id="crx-header-more" class="crx-icon-button" type="button" aria-label="더보기"><i class="fa-solid fa-bars"></i></button>
                </div>
            </div>
            <div class="crx-viewer-tools">
                <div class="crx-delete-actions">
                    <button id="crx-delete-selected-posts" class="crx-tool-button" type="button"><i class="fa-solid fa-trash"></i><span>선택 삭제</span></button>
                    <button id="crx-delete-category" class="crx-tool-button crx-danger" type="button"><i class="fa-solid fa-folder-minus"></i><span>전체 삭제</span></button>
                </div>
            </div>
            <div id="crx-post-list" class="crx-post-list"></div>
            ${canWritePost ? '<button class="crx-icon-button crx-write" type="button" aria-label="글쓰기"><i class="fa-solid fa-pencil"></i></button>' : ''}
        </div>
    `;
        }

        function buildViewerFrameHtml(result, index) {
            const activeApp = APP_PRESETS[state.activeAppKey] || null;
            const optionList = getCommunityOptions(index, state.activeAppKey);
            const hasOptions = optionList.length > 0;
            const communityOptions = hasOptions ? optionList.map(option => {
                return `<option value="${escapeHtml(option.key)}" ${option.key === state.activeViewKey ? 'selected' : ''}>${escapeHtml(option.label)}</option>`;
            }).join('') : `<option value="">${escapeHtml(activeApp?.label || '커뮤니티')}</option>`;
            const site = getViewLabel(index, state.activeViewKey) || activeApp?.label || SITE_PRESETS[state.activeCommunity]?.label || state.activeCommunity;
            const emptyState = hasOptions ? '' : '<div class="crx-empty-app">저장된 반응이 없습니다.</div>';
            const canWritePost = hasOptions && ['daumCafe', 'everytime'].includes(state.activeCommunity);

            return `
        <div class="crx-phone-community-viewer crx-viewer">
            <div class="crx-header crx-app-header crx-app-header-${escapeHtml(state.activeCommunity)}">
                <button id="crx-back-phone-home" class="crx-icon-button crx-back-home-button" type="button" aria-label="휴대폰 홈으로"><i class="fa-solid fa-chevron-left"></i></button>
                <div class="crx-viewer-heading">
                    <div class="crx-eyebrow">${escapeHtml(site)}</div>
                    <select id="crx-community-select" class="crx-title-select" aria-label="커뮤니티 선택"${hasOptions ? '' : ' disabled'}>${communityOptions}</select>
                </div>
                <div class="crx-header-actions">
                    ${renderAppHeaderDecorativeIcon(state.activeCommunity)}
                    <button id="crx-header-more" class="crx-icon-button" type="button" aria-label="더보기"${hasOptions ? '' : ' disabled'}><i class="fa-solid fa-bars"></i></button>
                </div>
            </div>
            <div class="crx-viewer-tools">
                <div class="crx-delete-actions">
                    <button id="crx-delete-selected-posts" class="crx-tool-button" type="button"${hasOptions ? '' : ' disabled'}><i class="fa-solid fa-trash"></i><span>선택 삭제</span></button>
                    <button id="crx-delete-category" class="crx-tool-button crx-danger" type="button"${hasOptions ? '' : ' disabled'}><i class="fa-solid fa-folder-minus"></i><span>전체 삭제</span></button>
                </div>
            </div>
            <div id="crx-post-list" class="crx-post-list">${emptyState}</div>
            ${canWritePost ? '<button class="crx-icon-button crx-write" type="button" aria-label="글쓰기"><i class="fa-solid fa-pencil"></i></button>' : ''}
        </div>
    `;
        }

        function buildPhoneComposerHtml(context, index = createEmptyIndex('unknown')) {
            return buildComposerFrameHtml(context, index);
        }

        function buildCommunityPhoneViewerHtml(result, index) {
            return buildViewerFrameHtml(result, index);
        }

        function getPostText(post, result, original = false) {
            if (result.generation.preserve_original) {
                return original ? post.original?.content : post.translation?.content;
            }
            return post.content;
        }

        function getReplyText(reply, result, original = false) {
            if (result.generation.preserve_original) {
                return original ? reply.original?.content : reply.translation?.content;
            }
            return reply.content;
        }

        function getPostTextPair(post, result) {
            return {
                translated: getPostText(post, result, false),
                original: getPostText(post, result, true),
            };
        }

        function getReplyTextPair(reply, result) {
            return {
                translated: getReplyText(reply, result, false),
                original: getReplyText(reply, result, true),
            };
        }

        function renderPostCheckbox(postKey) {
            return `<label class="crx-post-check"><input type="checkbox" value="${escapeHtml(postKey)}" aria-label="게시글 선택"></label>`;
        }

        function renderPostEditorContentFields(item, result, prefix) {
            const preserveOriginal = Boolean(result?.generation?.preserve_original);
            if (preserveOriginal) {
                return `
                <label class="crx-field-wrap">
                    <span class="crx-label">번역 언어</span>
                    <input id="${prefix}-translation-language" class="crx-field" type="text" value="${escapeHtml(item?.translation?.language || result?.generation?.output_language || '')}">
                </label>
                <label class="crx-field-wrap">
                    <span class="crx-label">원문 언어</span>
                    <input id="${prefix}-original-language" class="crx-field" type="text" value="${escapeHtml(item?.original?.language || '')}">
                </label>
                <label class="crx-field-wrap">
                    <span class="crx-label">번역 내용</span>
                    <textarea id="${prefix}-translation-content" class="crx-field crx-textarea">${escapeHtml(item?.translation?.content || '')}</textarea>
                </label>
                <label class="crx-field-wrap">
                    <span class="crx-label">원문 내용</span>
                    <textarea id="${prefix}-original-content" class="crx-field crx-textarea">${escapeHtml(item?.original?.content || '')}</textarea>
                </label>
            `;
            }

            return `
                <label class="crx-field-wrap">
                    <span class="crx-label">내용</span>
                    <textarea id="${prefix}-content" class="crx-field crx-textarea">${escapeHtml(item?.content || '')}</textarea>
                </label>
            `;
        }

        function renderPostEditorNumberField(id, label, value) {
            const number = Number(value || 0);
            return `
                <label class="crx-field-wrap">
                    <span class="crx-label">${label}</span>
                    <input id="${id}" class="crx-field" type="number" min="0" step="1" value="${Number.isFinite(number) ? Math.max(0, Math.round(number)) : 0}">
                </label>
            `;
        }

        function renderTwitterPostEditorSection(item, result, prefix = 'crx-edit', includeMetrics = true) {
            const replyCount = Number.isFinite(Number(item?.replies_count))
                ? Number(item.replies_count)
                : Array.isArray(item?.replies) ? item.replies.length : 0;
            return `
        <div class="crx-section">
            <label class="crx-field-wrap">
                <span class="crx-label">작성자</span>
                <input id="${prefix}-author" class="crx-field" type="text" value="${escapeHtml(item?.author || '')}">
            </label>
            <label class="crx-field-wrap">
                <span class="crx-label">아이디</span>
                <input id="${prefix}-handle" class="crx-field" type="text" value="${escapeHtml(item?.handle || '')}">
            </label>
            <label class="crx-field-wrap">
                <span class="crx-label">작성 시간</span>
                <input id="${prefix}-created-at" class="crx-field" type="text" value="${escapeHtml(item?.created_at || '')}">
            </label>
            ${renderPostEditorContentFields(item, result, prefix)}
            ${includeMetrics ? renderPostEditorNumberField(`${prefix}-likes`, '좋아요', item?.likes) : ''}
            ${includeMetrics ? renderPostEditorNumberField(`${prefix}-reposts`, '재게시', item?.reposts) : ''}
            ${includeMetrics ? renderPostEditorNumberField(`${prefix}-views`, '조회', item?.views) : ''}
            ${includeMetrics ? renderPostEditorNumberField(`${prefix}-replies-count`, '댓글 수', replyCount) : ''}
            <label class="crx-check-row">
                <input id="${prefix}-is-private" type="checkbox" ${item?.is_private ? 'checked' : ''}>
                <span class="crx-check-text"><span>비공개 계정</span></span>
            </label>
        </div>
    `;
        }

        function renderQuotedPostEditorSection(quotedPost, result) {
            if (!quotedPost) {
                return '';
            }

            return `
        <div class="crx-post-editor-section-title">인용 트윗</div>
        ${renderTwitterPostEditorSection(quotedPost, result, 'crx-edit-quote', false)}
    `;
        }

        function renderBoardPostEditorSection(item, result, targetType = 'post') {
            if (targetType === 'reply') {
                return `
        <div class="crx-section">
            <label class="crx-field-wrap">
                <span class="crx-label">작성 시간</span>
                <input id="crx-edit-created-at" class="crx-field" type="text" value="${escapeHtml(item?.created_at || '')}">
            </label>
            ${renderPostEditorContentFields(item, result, 'crx-edit')}
        </div>
    `;
            }

            const replyCount = Number.isFinite(Number(item?.replies_count))
                ? Number(item.replies_count)
                : Array.isArray(item?.replies) ? item.replies.length : 0;
            const categoryField = result?.generation?.site === 'daumCafe' ? '' : `
            <label class="crx-field-wrap">
                <span class="crx-label">게시판</span>
                <input id="crx-edit-category" class="crx-field" type="text" value="${escapeHtml(item?.category || '')}">
            </label>`;
            return `
        <div class="crx-section">
            ${categoryField}
            <label class="crx-field-wrap">
                <span class="crx-label">제목</span>
                <input id="crx-edit-title" class="crx-field" type="text" value="${escapeHtml(item?.title || '')}">
            </label>
            <label class="crx-field-wrap">
                <span class="crx-label">작성 시간</span>
                <input id="crx-edit-created-at" class="crx-field" type="text" value="${escapeHtml(item?.created_at || '')}">
            </label>
            ${renderPostEditorContentFields(item, result, 'crx-edit')}
            ${renderPostEditorNumberField('crx-edit-likes', '좋아요', item?.likes)}
            ${renderPostEditorNumberField('crx-edit-views', '조회', item?.views)}
            ${renderPostEditorNumberField('crx-edit-replies-count', '댓글 수', replyCount)}
        </div>
    `;
        }

        function renderWebNovelPostEditorSection(item, result) {
            const replyCount = Number.isFinite(Number(item?.replies_count))
                ? Number(item.replies_count)
                : Array.isArray(item?.replies) ? item.replies.length : 0;
            const rating = Math.max(1, Math.min(5, Math.round(Number(item?.rating || 5))));
            return `
        <div class="crx-section">
            <label class="crx-field-wrap">
                <span class="crx-label">리뷰어 ID</span>
                <input id="crx-edit-reviewer-id" class="crx-field" type="text" value="${escapeHtml(item?.reviewer_id || '')}">
            </label>
            <label class="crx-field-wrap">
                <span class="crx-label">별점</span>
                <input id="crx-edit-rating" class="crx-field" type="number" min="1" max="5" step="1" value="${rating}">
            </label>
            <label class="crx-field-wrap">
                <span class="crx-label">작성 시간</span>
                <input id="crx-edit-created-at" class="crx-field" type="text" value="${escapeHtml(item?.created_at || '')}">
            </label>
            ${renderPostEditorContentFields(item, result, 'crx-edit')}
            ${renderPostEditorNumberField('crx-edit-likes', '좋아요', item?.likes)}
            ${renderPostEditorNumberField('crx-edit-replies-count', '댓글 수', replyCount)}
        </div>
    `;
        }
        function renderPostEditorFooter() {
            return `
        <div class="crx-footer">
            <button id="crx-cancel-post-edit" class="crx-secondary-button" type="button">취소</button>
            <button id="crx-save-post-edit" class="crx-primary-button" type="button">저장하기</button>
        </div>
    `;
        }

        function buildGoogleResultEditorHtml(result = {}) {
            return `
        <div class="crx-popup crx-post-editor crx-google-result-editor">
            <div class="crx-sheet">
                <div class="crx-post-editor-section-title">검색 결과 수정</div>
                <div class="crx-section">
                    <label class="crx-field-wrap">
                        <span class="crx-label">제목</span>
                        <input id="crx-edit-google-title" class="crx-field" type="text" value="${escapeHtml(result?.title || '')}">
                    </label>
                    <label class="crx-field-wrap">
                        <span class="crx-label">URL</span>
                        <input id="crx-edit-google-url" class="crx-field" type="text" value="${escapeHtml(result?.url || '')}">
                    </label>
                    <label class="crx-field-wrap">
                        <span class="crx-label">설명</span>
                        <textarea id="crx-edit-google-snippet" class="crx-field crx-textarea">${escapeHtml(result?.snippet || '')}</textarea>
                    </label>
                </div>
            </div>
            ${renderPostEditorFooter()}
        </div>
    `;
        }

        function buildPaymentTransactionEditorHtml(transaction = {}) {
            return `
        <div class="crx-popup crx-post-editor crx-payment-transaction-editor">
            <div class="crx-sheet">
                <div class="crx-post-editor-section-title">결제 내역 수정</div>
                <div class="crx-section">
                    <label class="crx-field-wrap">
                        <span class="crx-label">결제처</span>
                        <input id="crx-edit-payment-description" class="crx-field" type="text" value="${escapeHtml(transaction?.description || '')}">
                    </label>
                    <label class="crx-field-wrap">
                        <span class="crx-label">결제 메모</span>
                        <textarea id="crx-edit-payment-detail-note" class="crx-field crx-textarea">${escapeHtml(transaction?.detail_note || '')}</textarea>
                    </label>
                    <label class="crx-field-wrap">
                        <span class="crx-label">금액 숫자</span>
                        <input id="crx-edit-payment-amount" class="crx-field" type="text" value="${escapeHtml(transaction?.amount ?? '')}">
                    </label>
                    <label class="crx-field-wrap">
                        <span class="crx-label">표시 금액</span>
                        <input id="crx-edit-payment-display-amount" class="crx-field" type="text" value="${escapeHtml(transaction?.display_amount || '')}">
                    </label>
                    <label class="crx-field-wrap">
                        <span class="crx-label">표시 시간</span>
                        <input id="crx-edit-payment-time-label" class="crx-field" type="text" value="${escapeHtml(transaction?.time_label || '')}">
                    </label>
                    <label class="crx-field-wrap">
                        <span class="crx-label">실제 시간</span>
                        <input id="crx-edit-payment-occurred-at" class="crx-field" type="text" value="${escapeHtml(transaction?.occurred_at || '')}">
                    </label>
                    <label class="crx-field-wrap">
                        <span class="crx-label">번역 결제처</span>
                        <input id="crx-edit-payment-description-translation" class="crx-field" type="text" value="${escapeHtml(transaction?.description_translation || '')}">
                    </label>
                    <label class="crx-field-wrap">
                        <span class="crx-label">번역 메모</span>
                        <textarea id="crx-edit-payment-detail-translation" class="crx-field crx-textarea">${escapeHtml(transaction?.detail_note_translation || '')}</textarea>
                    </label>
                </div>
            </div>
            ${renderPostEditorFooter()}
        </div>
    `;
        }

        function buildPostWriteHtml() {
            return `
        <div class="crx-popup crx-post-editor crx-post-write">
            <div class="crx-sheet">
                <div class="crx-section">
                    <label class="crx-field-wrap">
                        <span class="crx-label">제목</span>
                        <input id="crx-write-post-title" class="crx-field" type="text" placeholder="제목을 입력하세요">
                    </label>
                    <label class="crx-field-wrap">
                        <span class="crx-label">내용</span>
                        <textarea id="crx-write-post-content" class="crx-field crx-textarea" placeholder="내용을 입력하세요"></textarea>
                    </label>
                </div>
            </div>
            <div class="crx-footer">
                <button id="crx-cancel-post-write" class="crx-secondary-button" type="button">취소</button>
                <button id="crx-submit-post-write" class="crx-primary-button" type="button">작성하기</button>
            </div>
        </div>
    `;
        }

        function buildCommentWriteHtml() {
            return `
        <div class="crx-popup crx-post-editor crx-comment-write">
            <div class="crx-sheet">
                <div class="crx-section">
                    <label class="crx-field-wrap">
                        <span class="crx-label">댓글 내용</span>
                        <textarea id="crx-write-comment-content" class="crx-field crx-textarea" placeholder="댓글을 입력하세요"></textarea>
                    </label>
                </div>
            </div>
            <div class="crx-footer">
                <button id="crx-cancel-comment-write" class="crx-secondary-button" type="button">취소</button>
                <button id="crx-submit-comment-write" class="crx-primary-button" type="button">작성하기</button>
            </div>
        </div>
    `;
        }

        function buildPostEditorHtml(item, result, options = {}) {
            const site = result?.generation?.site || '';
            const isBoard = site === 'daumCafe' || site === 'everytime';
            const body = site === 'webNovelReview'
                ? renderWebNovelPostEditorSection(item, result)
                : isBoard
                    ? renderBoardPostEditorSection(item, result, options.targetType)
                    : `${renderTwitterPostEditorSection(item, result)}${options.targetType === 'reply' ? '' : renderQuotedPostEditorSection(item?.quoted_post, result)}`;
            return `
        <div class="crx-popup crx-post-editor">
            <div class="crx-sheet">
                ${body}
            </div>
            ${renderPostEditorFooter()}
        </div>
    `;
        }
        function renderOriginalContent(original, className = 'crx-content crx-original') {
            return original ? `<div class="${className}">${escapeHtml(original)}</div>` : '';
        }

        const LANGUAGE_LABELS_BY_OUTPUT = Object.freeze({
            ko: Object.freeze({
                ko: '한국어',
                ja: '일본어',
                en: '영어',
                zh: '중국어',
            }),
            ja: Object.freeze({
                ko: '韓国語',
                ja: '日本語',
                en: '英語',
                zh: '中国語',
            }),
            en: Object.freeze({
                ko: 'Korean',
                ja: 'Japanese',
                en: 'English',
                zh: 'Chinese',
            }),
            zh: Object.freeze({
                ko: '韩语',
                ja: '日语',
                en: '英语',
                zh: '中文',
            }),
        });

        function renderTranslationBar(post, result) {
            if (!result.generation.preserve_original || !post.original || !post.translation) {
                return '';
            }

            return `
        <div class="crx-translation-bar">
            <span>원문 언어 ${escapeHtml(getLanguageLabel(post.original.language, result.generation.output_language))}</span>
            <button class="crx-translation-toggle" type="button">원본 보기</button>
        </div>
    `;
        }

        function getLanguageLabel(language, outputLanguage = '') {
            const normalizedLanguage = String(language || '');
            const normalizedOutputLanguage = String(outputLanguage || '');
            return LANGUAGE_LABELS_BY_OUTPUT[normalizedOutputLanguage]?.[normalizedLanguage]
                || LANGUAGE_PRESETS[normalizedLanguage]
                || normalizedLanguage
                || '원문';
        }

        const TWITTER_AVATAR_PALETTE = Object.freeze([
            ['#ff4d6d', '#f9c74f', '#00bbf9', 'rgba(255, 255, 255, 0.44)'],
            ['#7c3aed', '#ec4899', '#f97316', 'rgba(255, 255, 255, 0.42)'],
            ['#06b6d4', '#22c55e', '#fde047', 'rgba(255, 255, 255, 0.4)'],
            ['#2563eb', '#a855f7', '#fb7185', 'rgba(255, 255, 255, 0.42)'],
            ['#14b8a6', '#84cc16', '#f59e0b', 'rgba(255, 255, 255, 0.4)'],
            ['#f43f5e', '#8b5cf6', '#38bdf8', 'rgba(255, 255, 255, 0.42)'],
            ['#fb923c', '#ef4444', '#a855f7', 'rgba(255, 255, 255, 0.4)'],
            ['#2dd4bf', '#3b82f6', '#c084fc', 'rgba(255, 255, 255, 0.42)'],
            ['#eab308', '#22c55e', '#0ea5e9', 'rgba(255, 255, 255, 0.4)'],
            ['#f472b6', '#facc15', '#34d399', 'rgba(255, 255, 255, 0.42)'],
            ['#e9ffb9', '#ffd635', '#ffb180', 'rgb(0 0 0 / 0.42)'],
        ]);

        const TWITTER_AVATAR_PATTERNS = Object.freeze(['rings', 'grid', 'stripes', 'dots', 'beam', 'corner']);
        const TWITTER_AVATAR_ANGLES = Object.freeze(['25deg', '70deg', '120deg', '160deg', '210deg', '260deg', '315deg']);
        const TWITTER_AVATAR_EMOJIS = Object.freeze(['✨', '🔥', '💫', '🌙', '🫧', '🍀', '🧃', '🎧', '🪐', '⚡', '🍒', '🩵', '💜', '😵‍💫', '🤍', '🦋', '😒', '👌', '😘', '💕', '🎶', '🎇', '🎃', '🍆', '🍏', '🥐']);

        function hashString(value) {
            const text = String(value || '');
            let hash = 2166136261;
            for (let index = 0; index < text.length; index += 1) {
                hash ^= text.charCodeAt(index);
                hash = Math.imul(hash, 16777619);
            }
            return hash >>> 0;
        }

        function getTwitterAvatarStyle(author, handle = '') {
            const key = `${author || ''}|${handle || ''}`.trim() || 'anonymous';
            const hash = hashString(key);
            const [start, mid, end, accent] = TWITTER_AVATAR_PALETTE[hash % TWITTER_AVATAR_PALETTE.length];
            const pattern = TWITTER_AVATAR_PATTERNS[Math.floor(hash / TWITTER_AVATAR_PALETTE.length) % TWITTER_AVATAR_PATTERNS.length];
            const angle = TWITTER_AVATAR_ANGLES[Math.floor(hash / 17) % TWITTER_AVATAR_ANGLES.length];
            return `--crx-avatar-angle: ${angle}; --crx-avatar-start: ${start}; --crx-avatar-mid: ${mid}; --crx-avatar-end: ${end}; --crx-avatar-accent: ${accent}; --crx-avatar-pattern: ${pattern};`;
        }

        function getTwitterAvatarContent(author, handle = '') {
            const key = `${author || ''}|${handle || ''}`.trim() || 'anonymous';
            const hash = hashString(key);
            if (hash % 2 === 0) {
                return '';
            }
            return escapeHtml(TWITTER_AVATAR_EMOJIS[Math.floor(hash / 3) % TWITTER_AVATAR_EMOJIS.length]);
        }

        function renderTwitterPrivateLock(isPrivate) {
            return isPrivate ? '<i class="fa-solid fa-lock crx-twitter-lock" aria-label="비공개 계정"></i>' : '';
        }

        function formatMetric(value) {
            const number = Number(value || 0);
            if (!Number.isFinite(number) || number <= 0) {
                return '';
            }
            if (number >= 10000) {
                return `${Math.round(number / 1000) / 10}만`;
            }
            if (number >= 1000) {
                return `${Math.round(number / 100) / 10}천`;
            }
            return String(number);
        }

        function getDaumTitle(post) {
            return post.title;
        }

        function getDaumCategory(post) {
            return post.category;
        }

        function renderAppHeaderDecorativeIcon(site) {
            if (site === 'daumCafe') {
                return '<i class="fa-regular fa-bookmark" aria-hidden="true"></i>';
            }
            if (site === 'everytime') {
                return '<i class="fa-regular fa-bell-slash" aria-hidden="true"></i>';
            }
            return '';
        }

        function formatDaumNumber(value) {
            const number = Number(value || 0);
            if (!Number.isFinite(number) || number <= 0) {
                return '0';
            }
            return number.toLocaleString('ko-KR');
        }

        function getPostReplyCount(post) {
            const explicit = Number(post?.replies_count);
            if (Number.isFinite(explicit)) {
                return Math.max(0, explicit);
            }
            return Array.isArray(post?.replies) ? post.replies.length : 0;
        }

        function getDateOrNull(value) {
            const date = new Date(value || '');
            return Number.isNaN(date.getTime()) ? null : date;
        }

        function isSameLocalDay(a, b) {
            return a.getFullYear() === b.getFullYear()
                && a.getMonth() === b.getMonth()
                && a.getDate() === b.getDate();
        }

        function isSameLocalYear(a, b) {
            return a.getFullYear() === b.getFullYear();
        }

        function pad2(value) {
            return String(value).padStart(2, '0');
        }

        function getResultDateValues(result, includeReplies = false) {
            const posts = Array.isArray(result?.posts) ? result.posts : [];
            if (!includeReplies) {
                return posts.map(post => post?.created_at);
            }
            return posts.flatMap(post => [post?.created_at, ...(Array.isArray(post?.replies) ? post.replies.map(reply => reply?.created_at) : [])]);
        }

        function getResultReferenceDate(result) {
            if (result?.generation?.reaction_mode === 'npc') {
                const cachedMs = getDateOrNull(result?.now)?.getTime();
                if (Number.isFinite(cachedMs)) {
                    return new Date(cachedMs);
                }
                const newestTime = getResultDateValues(result)
                    .map(value => getDateOrNull(value)?.getTime())
                    .filter(Number.isFinite)
                    .reduce((newest, time) => Math.max(newest, time), -Infinity);
                return Number.isFinite(newestTime) ? new Date(newestTime) : new Date();
            }

            const newestTime = getResultDateValues(result, true)
                .map(value => getDateOrNull(value)?.getTime())
                .filter(Number.isFinite)
                .reduce((newest, time) => Math.max(newest, time), -Infinity);
            const now = Date.now();
            return new Date(Number.isFinite(newestTime) ? Math.max(now, newestTime) : now);
        }

        function formatTwitterDate(value, referenceDate = new Date()) {
            const date = getDateOrNull(value);
            if (!date) {
                return '방금 전';
            }

            const now = referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime()) ? referenceDate : new Date();
            const diffMs = Math.max(0, now.getTime() - date.getTime());
            const minutes = Math.floor(diffMs / 60000);
            if (minutes < 60) {
                return `${Math.max(1, minutes)}분 전`;
            }

            const hours = Math.floor(diffMs / 3600000);
            if (hours < 24) {
                return `${hours}시간 전`;
            }

            const days = Math.floor(diffMs / 86400000);
            if (days < 7) {
                return `${Math.max(1, days)}일 전`;
            }

            if (date.getFullYear() === now.getFullYear()) {
                return `${date.getMonth() + 1}월 ${date.getDate()}일`;
            }

            return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
        }

        function formatDaumDate(value, referenceDate = new Date()) {
            const date = getDateOrNull(value);
            if (!date) {
                return '방금';
            }

            const now = referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime()) ? referenceDate : new Date();
            if (isSameLocalDay(date, now)) {
                return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
            }
            if (isSameLocalYear(date, now)) {
                return `${date.getMonth() + 1}월 ${date.getDate()}일`;
            }

            return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
        }

        function formatDaumDetailDate(value, referenceDate = new Date()) {
            const date = getDateOrNull(value);
            if (!date) {
                return '방금';
            }

            const now = referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime()) ? referenceDate : new Date();
            if (isSameLocalDay(date, now)) {
                return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
            }
            if (isSameLocalYear(date, now)) {
                return `${pad2(date.getMonth() + 1)}월 ${pad2(date.getDate())}일 ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
            }

            return `${date.getFullYear()}년 ${pad2(date.getMonth() + 1)}월 ${pad2(date.getDate())}일 ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
        }

        function formatEverytimeDetailDate(value) {
            const date = getDateOrNull(value);
            if (!date) {
                return '방금';
            }
            return `${pad2(date.getMonth() + 1)}/${pad2(date.getDate())} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
        }

        function formatReviewDate(value) {
            const date = getDateOrNull(value);
            if (!date) {
                return '오늘';
            }
            return `${date.getFullYear()}.${pad2(date.getMonth() + 1)}.${pad2(date.getDate())}`;
        }

        function formatReviewReplyDate(value) {
            const date = getDateOrNull(value);
            if (!date) {
                return '오늘';
            }
            return `${formatReviewDate(value)} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
        }

        function renderStarRating(value) {
            const rating = Math.max(1, Math.min(5, Math.round(Number(value || 5))));
            return Array.from({ length: 5 }, (_, index) => `<span class="${index < rating ? 'is-filled' : ''}">★</span>`).join('');
        }

        function renderWebNovelReviewPost(post, result, postKey = getPostKey(result.id, post.id)) {
            const { translated, original } = getPostTextPair(post, result);
            const replies = post.replies.map(reply => renderWebNovelReviewReply(reply, result)).join('');
            const commentCount = getPostReplyCount(post);
            const reviewerId = post.reviewer_id || createMaskedReviewerId(post.id);
            const repliesId = `crx-webnovel-replies-${sanitizeId(postKey)}`;

            return `
        <article class="crx-post crx-webnovel-review" data-post-key="${escapeHtml(postKey)}">
            ${renderPostCheckbox(postKey)}
            <div class="crx-webnovel-stars" aria-label="별점 ${escapeHtml(post.rating)}점">${renderStarRating(post.rating)}</div>
            ${renderTranslationBar(post, result)}
            <div class="crx-content crx-webnovel-content crx-translated">${escapeHtml(translated)}</div>
            ${renderOriginalContent(original, 'crx-content crx-webnovel-content crx-original')}
            <div class="crx-webnovel-row">
                <div class="crx-webnovel-user">
                    <span class="crx-webnovel-buyer">구매자</span>
                    <span>${escapeHtml(reviewerId)}</span>
                </div>
                <div class="crx-webnovel-actions">
                    <button class="crx-webnovel-comment-toggle" type="button" aria-expanded="false" aria-controls="${escapeHtml(repliesId)}"${commentCount ? '' : ' disabled'}>댓글 ${formatDaumNumber(commentCount)}</button>
                    <span id="crx-webnovel-edit"><i class="fa-regular fa-thumbs-up" aria-hidden="true"></i> ${formatDaumNumber(post.likes)}</span>
                </div>
            </div>
            <div class="crx-webnovel-date">${escapeHtml(formatReviewDate(post.created_at))} <span>|</span> 신고 · 차단</div>
            <div id="${escapeHtml(repliesId)}" class="crx-webnovel-replies" hidden>
                ${replies || '<div class="crx-webnovel-empty-replies">댓글이 없습니다.</div>'}
            </div>
        </article>
    `;
        }

        function renderWebNovelReviewReply(reply, result) {
            const { translated, original } = getReplyTextPair(reply, result);
            const reviewerId = reply.reviewer_id || createMaskedReviewerId(reply.id);
            const createdAt = formatReviewReplyDate(reply.created_at);
            return `
        <div class="crx-webnovel-reply">
            <div class="crx-webnovel-reply-line">
                <span class="crx-webnovel-reply-mark">ㄴ</span>
                <div class="crx-content crx-webnovel-reply-content crx-translated">${escapeHtml(translated)}</div>
            </div>
            ${renderOriginalContent(original)}
            <div class="crx-webnovel-reply-meta">
                <span>${escapeHtml(reviewerId)}</span>
                <span>|</span>
                <span>${escapeHtml(createdAt)}</span>
                <span>|</span>
                <span>신고 · 차단</span>
            </div>
        </div>
    `;
        }

        function renderTwitterPost(post, result, postKey = getPostKey(result.id, post.id)) {
            const { translated, original } = getPostTextPair(post, result);
            const referenceDate = getResultReferenceDate(result);
            const replies = post.replies.map((reply, index) => renderTwitterReply(reply, result, index < post.replies.length - 1, referenceDate, postKey)).join('');
            const createdAtLabel = formatTwitterDate(post.created_at, referenceDate);
            const commentCount = getPostReplyCount(post);

            return `
        <article class="crx-post crx-twitter-post" data-post-key="${escapeHtml(postKey)}">
            ${renderPostCheckbox(postKey)}
            <div class="crx-twitter-row crx-twitter-main-row${post.is_private ? ' private' : ''}">
                <div class="crx-twitter-avatar-slot ${replies ? 'has-replies' : ''}">
                    <div class="crx-twitter-avatar" style="${escapeHtml(getTwitterAvatarStyle(post.author, post.handle))}" aria-hidden="true"><span class="crx-twitter-avatar-symbol">${getTwitterAvatarContent(post.author, post.handle)}</span></div>
                </div>
                <div class="crx-twitter-body">
                    <div class="crx-twitter-head">
                        <span class="crx-twitter-author">${escapeHtml(post.author)}</span>
                        ${renderTwitterPrivateLock(post.is_private)}
                        ${post.handle ? `<span class="crx-twitter-handle">${escapeHtml(post.handle)}</span>` : ''}
                        <span class="crx-dot">·</span>
                        <span class="crx-twitter-time">${escapeHtml(createdAtLabel)}</span>
                        <button class="crx-twitter-more" type="button" data-crx-edit-target="post" data-post-key="${escapeHtml(postKey)}" aria-label="Edit post"><i class="fa-solid fa-ellipsis" aria-hidden="true"></i></button>
                    </div>
                    ${renderTranslationBar(post, result)}
                    <div class="crx-content crx-translated">${escapeHtml(translated)}</div>
                    ${renderOriginalContent(original)}
                    ${renderQuotedTweet(post.quoted_post, result, referenceDate)}
                    <div class="crx-twitter-actions">
                        <div title="댓글"><i class="fa-regular fa-comment"></i><span>${formatMetric(commentCount)}</span></div>
                        <div title="재게시"><i class="fa-solid fa-retweet"></i><span>${formatMetric(post.reposts)}</span></div>
                        <div title="좋아요"><i class="fa-regular fa-heart"></i><span>${formatMetric(post.likes)}</span></div>
                        <div title="조회"><i class="fa-solid fa-chart-simple"></i><span>${formatMetric(post.views)}</span></div>
                        <div class="flex-0" title="북마크"><i class="fa-regular fa-bookmark"></i></div>
                        <div class="flex-0" title="공유"><i class="fa-solid fa-arrow-up-from-bracket"></i></div>
                    </div>
                </div>
            </div>
            ${replies ? `<div class="crx-twitter-replies">${replies}</div>` : ''}
        </article>
    `;
        }

        function renderQuotedTweet(quotedPost, result, referenceDate = getResultReferenceDate(result)) {
            if (!quotedPost) {
                return '';
            }

            const { translated, original } = getPostTextPair(quotedPost, result);
            if (!translated && !original) {
                return '';
            }

            return `
        <div class="crx-twitter-quote">
            <div class="crx-twitter-quote-header">
                <div class="crx-twitter-avatar crx-twitter-quote-avatar" style="${escapeHtml(getTwitterAvatarStyle(quotedPost.author, quotedPost.handle))}" aria-hidden="true"><span class="crx-twitter-avatar-symbol">${getTwitterAvatarContent(quotedPost.author, quotedPost.handle)}</span></div>
                <div class="crx-twitter-quote-meta">
                    <span class="crx-twitter-quote-author">${escapeHtml(quotedPost.author || '익명')}</span>
                    ${renderTwitterPrivateLock(quotedPost.is_private)}
                    ${quotedPost.handle ? `<span class="crx-twitter-quote-handle">${escapeHtml(quotedPost.handle)}</span>` : ''}
                    ${quotedPost.created_at ? `<span class="crx-twitter-quote-dot">·</span><span class="crx-twitter-quote-time">${escapeHtml(formatTwitterDate(quotedPost.created_at, referenceDate))}</span>` : ''}
                </div>
            </div>
            <div class="crx-twitter-quote-content crx-translated">${escapeHtml(translated)}</div>
            ${renderOriginalContent(original, 'crx-twitter-quote-content crx-twitter-quote-original crx-original')}
        </div>
    `;
        }

        function renderTwitterReply(reply, result, hasFollowingReply = false, referenceDate = getResultReferenceDate(result), postKey = '') {
            const { translated, original } = getReplyTextPair(reply, result);
            const createdAtLabel = formatTwitterDate(reply.created_at, referenceDate);
            return `
        <div class="crx-twitter-row crx-twitter-reply${reply.is_private ? ' private' : ''}">
            <div class="crx-twitter-reply-avatar-slot ${hasFollowingReply ? 'has-following-reply' : ''}">
                <div class="crx-twitter-avatar crx-twitter-avatar-small" style="${escapeHtml(getTwitterAvatarStyle(reply.author, reply.handle))}" aria-hidden="true"><span class="crx-twitter-avatar-symbol">${getTwitterAvatarContent(reply.author, reply.handle)}</span></div>
            </div>
            <div class="crx-twitter-reply-body">
                <div class="crx-twitter-head">
                    <span class="crx-twitter-author">${escapeHtml(reply.author)}</span>
                    ${renderTwitterPrivateLock(reply.is_private)}
                    ${reply.handle ? `<span class="crx-twitter-handle">${escapeHtml(reply.handle)}</span>` : ''}
                    <span class="crx-dot">·</span>
                    <span class="crx-twitter-time">${escapeHtml(createdAtLabel)}</span>
                    <button class="crx-twitter-more" type="button" data-crx-edit-target="reply" data-post-key="${escapeHtml(postKey)}" data-reply-id="${escapeHtml(reply.id)}" aria-label="Edit reply"><i class="fa-solid fa-ellipsis" aria-hidden="true"></i></button>
                </div>
                <div class="crx-content crx-translated">${escapeHtml(translated)}</div>
                ${renderOriginalContent(original)}
                <div class="crx-twitter-reply-actions" aria-hidden="true">
                    <div title="댓글"><i class="fa-regular fa-comment"></i><span>${formatMetric(reply.replies_count || 0)}</span></div>
                    <div title="재게시"><i class="fa-solid fa-retweet"></i><span>${formatMetric(reply.reposts || 0)}</span></div>
                    <div title="좋아요"><i class="fa-regular fa-heart"></i><span>${formatMetric(reply.likes)}</span></div>
                    <div title="조회"><i class="fa-solid fa-chart-simple"></i><span>${formatMetric(reply.views || 0)}</span></div>
                    <div class="flex-0" title="북마크"><i class="fa-regular fa-bookmark"></i></div>
                    <div class="flex-0" title="공유"><i class="fa-solid fa-arrow-up-from-bracket"></i></div>
                </div>
            </div>
        </div>
    `;
        }

        function renderDaumListItem(post, postKey, isLatestResult = false, result = null, referenceDate = null) {
            const commentCount = getPostReplyCount(post);
            const author = getDaumAuthor(post.author);
            const createdAtLabel = formatDaumDate(post.created_at, referenceDate || getResultReferenceDate(result));

            return `
        <article class="crx-post crx-daum-list-item" data-post-key="${escapeHtml(postKey)}" role="button" tabindex="0">
            ${renderPostCheckbox(postKey)}
            <div class="crx-daum-list-main">
                <div class="crx-daum-list-title">${escapeHtml(getDaumTitle(post))}</div>
                <div class="crx-daum-list-meta">
                    <span>${escapeHtml(author)}</span>
                    <span class="crx-daum-meta-dot">·</span>
                    <span>${escapeHtml(createdAtLabel)}</span>
                    ${isLatestResult ? '<span class="crx-daum-new-badge">N</span><span class="crx-daum-meta-dot">·</span>' : ''}
                    <span>조회 ${formatDaumNumber(post.views)}</span>
                </div>
            </div>
            <div class="crx-daum-list-count">
                <span>${formatDaumNumber(commentCount)}</span>
            </div>
        </article>
    `;
        }

        function renderDaumPost(post, result, postKey = getPostKey(result.id, post.id), referenceDate = getResultReferenceDate(result)) {
            const { translated, original } = getPostTextPair(post, result);
            const postIsUser = Boolean(post.is_user);
            const replies = post.replies.map(reply => renderDaumReply(reply, result, postKey, postIsUser, referenceDate)).join('');
            const commentCount = getPostReplyCount(post);
            const author = getDaumAuthor(post.author);
            const createdAtLabel = formatDaumDetailDate(post.created_at, referenceDate);

            return `
        <article class="crx-post crx-daum-post" data-post-key="${escapeHtml(postKey)}">
            <div class="crx-daum-card">
                <div class="crx-daum-top">
                    <div class="crx-daum-heading">${escapeHtml(getDaumTitle(post))}</div>
                    <div class="crx-daum-meta-row">
                        <div class="crx-daum-writer">
                            <span>${escapeHtml(author)}</span>
                        </div>
                        <div class="crx-daum-detail-stats">
                            <span><i class="fa-regular fa-clock"></i> ${escapeHtml(createdAtLabel)}</span>
                            <span>·</span>
                            <span><i class="fa-regular fa-rectangle-list"></i> ${formatDaumNumber(post.views)}</span>
                        </div>
                        <div class="crx-daum-detail-comment-count">${formatDaumNumber(commentCount)}</div>
                    </div>
                </div>
                <div class="crx-daum-body">
                    ${renderTranslationBar(post, result)}
                    <div class="crx-content crx-translated">${escapeHtml(translated)}</div>
                    ${renderOriginalContent(original)}
                </div>
                <div class="crx-daum-comment-area">
                    <div class="crx-daum-comment-head">
                        <span class="crx-daum-comment-bell"><i class="fa-regular fa-bell"></i></span>
                        <span>댓글</span>
                        <span class="crx-daum-comment-total">${formatDaumNumber(commentCount)}</span>
                    </div>
                    <div class="crx-daum-replies">${replies || '<div class="crx-daum-empty-comment">댓글이 없습니다.</div>'}</div>
                </div>
                <div class="crx-daum-return-row">
                    <button class="crx-comment-write" type="button" data-post-key="${escapeHtml(postKey)}">댓글쓰기</button>
                </div>
            </div>
        </article>
    `;
        }

        function renderDaumReply(reply, result, postKey, postIsUser = false, referenceDate = getResultReferenceDate(result)) {
            const { translated, original } = getReplyTextPair(reply, result);
            const author = getDaumAuthor(reply.author);
            const createdAtLabel = formatDaumDetailDate(reply.created_at, referenceDate);
            const isAuthorComment = postIsUser && Boolean(reply.is_user);
            return `
        <div class="crx-daum-reply ${reply.is_reply ? 'is-reply' : ''}" data-post-key="${escapeHtml(postKey)}" data-reply-id="${escapeHtml(reply.id)}">
            ${reply.is_reply ? '<span class="crx-daum-reply-mark">ㄴ</span>' : ''}
            <div class="crx-daum-reply-head">
                <div>
                    <span class="crx-daum-reply-author">${escapeHtml(author)}</span>
                    ${isAuthorComment ? '<span class="crx-daum-author-badge">작성자</span>' : ''}
                </div>
                <span class="crx-daum-reply-menu" aria-label="댓글 메뉴"><i class="fa-solid fa-ellipsis-vertical"></i></span>
            </div>
            <div class="crx-daum-reply-time">${escapeHtml(createdAtLabel)}</div>
            <div class="crx-content crx-translated">${escapeHtml(translated)}</div>
            ${renderOriginalContent(original)}
        </div>
    `;
        }

        function getEverytimeAnonymousName(value, fallback = 1) {
            const text = String(value || '').trim();
            if (/^익명(?:\d+)?$/.test(text) || text === '익명 (글쓴이)') {
                return text;
            }
            return fallback <= 1 ? '익명' : `익명${fallback}`;
        }

        function renderEverytimeListItem(post, result, postKey, referenceDate = getResultReferenceDate(result)) {
            const commentCount = getPostReplyCount(post);
            const translated = getPostText(post, result, false) || post.content || '';
            const createdAtLabel = formatTwitterDate(post.created_at, referenceDate);

            return `
        <article class="crx-post crx-daum-list-item crx-everytime-list-item" data-post-key="${escapeHtml(postKey)}" role="button" tabindex="0">
            ${renderPostCheckbox(postKey)}
            <div class="crx-everytime-board-chip">${escapeHtml(getDaumCategory(post) || '자유게시판')}</div>
            <div class="crx-everytime-list-title">${escapeHtml(getDaumTitle(post))}</div>
            <div class="crx-content crx-everytime-list-content">${escapeHtml(translated)}</div>
            <div class="crx-everytime-list-meta">
                <span class="crx-everytime-like"><i class="fa-regular fa-thumbs-up" aria-hidden="true"></i> ${formatDaumNumber(post.likes)}</span>
                <span class="crx-everytime-comment"><i class="fa-regular fa-comment" aria-hidden="true"></i> ${formatDaumNumber(commentCount)}</span>
                <span class="crx-everytime-divider">|</span>
                <span>${escapeHtml(createdAtLabel)}</span>
                <span class="crx-everytime-divider">|</span>
                <span>익명</span>
            </div>
        </article>
    `;
        }

        function renderEverytimePost(post, result, postKey = getPostKey(result.id, post.id), referenceDate = getResultReferenceDate(result)) {
            const { translated, original } = getPostTextPair(post, result);
            const postIsUser = Boolean(post.is_user);
            const replies = post.replies.map((reply, index) => renderEverytimeReply(reply, result, index + 1, postKey, postIsUser, referenceDate)).join('');
            const commentCount = getPostReplyCount(post);
            const createdAtLabel = formatEverytimeDetailDate(post.created_at);

            return `
        <article class="crx-post crx-everytime-post" data-post-key="${escapeHtml(postKey)}">
            <div class="crx-everytime-card">
                <div class="crx-everytime-article">
                    <div class="crx-everytime-author-row">
                        <span class="crx-everytime-avatar" aria-hidden="true"></span>
                        <div>
                            <div class="crx-everytime-author">익명</div>
                            <div class="crx-everytime-date">${escapeHtml(createdAtLabel)}</div>
                        </div>
                    </div>
                    <h3 class="crx-everytime-heading">${escapeHtml(getDaumTitle(post))}</h3>
                    ${renderTranslationBar(post, result)}
                    <div class="crx-content crx-everytime-content crx-translated">${escapeHtml(translated)}</div>
                    ${renderOriginalContent(original, 'crx-content crx-everytime-content crx-original')}
                    <div class="crx-everytime-stats">
                        <span class="crx-everytime-like"><i class="fa-regular fa-thumbs-up" aria-hidden="true"></i> ${formatDaumNumber(post.likes)}</span>
                        <span class="crx-everytime-comment"><i class="fa-regular fa-comment" aria-hidden="true"></i> ${formatDaumNumber(commentCount)}</span>
                        <span class="crx-everytime-scrap"><i class="fa-regular fa-star" aria-hidden="true"></i> 0</span>
                    </div>
                    <div class="crx-everytime-buttons">
                        <button type="button"><i class="fa-regular fa-thumbs-up" aria-hidden="true"></i> 공감</button>
                        <button type="button"><i class="fa-regular fa-star" aria-hidden="true"></i> 스크랩</button>
                    </div>
                </div>
                <div class="crx-everytime-replies">${replies || '<div class="crx-everytime-empty-comment">댓글이 없습니다.</div>'}</div>
                <div class="crx-everytime-comment-input" data-post-key="${escapeHtml(postKey)}">
                    <span><i class="fa-regular fa-square-check"></i> 익명</span>
                    <input class="crx-everytime-comment-field" type="text" placeholder="댓글을 입력하세요.">
                    <button id="everytime-comment-submit" class="crx-everytime-comment-submit" type="button" aria-label="댓글 작성"><i class="fa-regular fa-paper-plane"></i></button>
                </div>
            </div>
        </article>
    `;
        }

        function renderEverytimeReply(reply, result, index, postKey, postIsUser = false, referenceDate = getResultReferenceDate(result)) {
            const { translated, original } = getReplyTextPair(reply, result);
            const isAuthorComment = postIsUser && Boolean(reply.is_user);
            const author = isAuthorComment ? '익명(글쓴이)' : getEverytimeAnonymousName(reply.author, index);
            const createdAtLabel = formatEverytimeDetailDate(reply.created_at);

            return `
        <div class="crx-everytime-reply${reply.is_reply ? ' is-reply' : ''}" data-post-key="${escapeHtml(postKey)}" data-reply-id="${escapeHtml(reply.id)}">
            ${reply.is_reply ? '<span class="crx-everytime-reply-mark"><i class="fa-solid fa-arrow-turn-up"></i></span>' : ''}
            ${reply.is_reply ? '<div class="crx-everytime-reply-wrap">' : ''}
            <div class="crx-everytime-reply-header">
                <span class="crx-everytime-avatar crx-everytime-reply-avatar" aria-hidden="true"></span>
                <div class="crx-everytime-reply-top">
                    <span class="crx-everytime-reply-author${isAuthorComment ? ' is-author' : ''}">${escapeHtml(author)}</span>
                    <span class="crx-everytime-reply-actions">${reply.is_reply ? '' : '<button class="crx-everytime-reply-comment" type="button" aria-label="답댓글"><i class="fa-solid fa-comment"></i></button>'}<i class="fa-solid fa-thumbs-up" aria-hidden="true"></i><button class="crx-everytime-reply-more" type="button" aria-label="더보기"><i class="fa-solid fa-ellipsis-vertical"></i></button></span>
                </div>
            </div>
            <div class="crx-everytime-reply-body">
                <div class="crx-content crx-everytime-reply-content crx-translated">${escapeHtml(translated)}</div>
                ${renderOriginalContent(original, 'crx-content crx-everytime-reply-content crx-original')}
                <div class="crx-everytime-reply-date">${escapeHtml(createdAtLabel)}${reply.likes ? ` <span><i class="fa-regular fa-thumbs-up"></i> ${formatDaumNumber(reply.likes)}</span>` : ''}</div>
            </div>
            ${reply.is_reply ? '</div>' : ''}
        </div>
    `;
        }

        function getDaumAuthor() {
            return '익명';
        }

        return {
            buildCommunityPhoneViewerHtml,
            buildPhoneComposerHtml,
            buildBasicComposerHtml,
            buildBasicViewerHtml,
            buildGoogleResultEditorHtml,
            buildPaymentTransactionEditorHtml,
            buildPostEditorHtml,
            buildPostWriteHtml,
            buildCommentWriteHtml,
            renderDaumListItem,
            renderDaumPost,
            renderEverytimeListItem,
            renderEverytimePost,
            renderTwitterPost,
            renderWebNovelReviewPost,
        };
    }

    return { create };
})();
