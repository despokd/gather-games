<script>
  import data from "./games.json";
  import legal from "./legal.json";
  import "carbon-components-svelte/css/all.css";
  import LogoGithub from "carbon-icons-svelte/lib/LogoGithub.svelte";
  import Information from "carbon-icons-svelte/lib/Information.svelte";
  import Play from "carbon-icons-svelte/lib/Play.svelte";
  import Add from "carbon-icons-svelte/lib/Add.svelte";
  import Close from "carbon-icons-svelte/lib/Close.svelte";
  import Renew from "carbon-icons-svelte/lib/Renew.svelte";
  import Copy from "carbon-icons-svelte/lib/Copy.svelte";
  import Launch from "carbon-icons-svelte/lib/Launch.svelte";
  import User from "carbon-icons-svelte/lib/User.svelte";
  import Star from "carbon-icons-svelte/lib/Star.svelte";
  import {
    Button,
    Form,
    Header,
    HeaderUtilities,
    HeaderActionLink,
    HeaderSearch,
    Link,
    Loading,
    Modal,
    SkipToContent,
    TextInput,
    ClickableTile,
    Content,
    Grid,
    Row,
    Column,
  } from "carbon-components-svelte";

  /** order games by name */
  const orderBy = (arr, props, orders = "asc") =>
    [...arr].sort((a, b) =>
      props.reduce((acc, prop, i) => {
        if (acc === 0) {
          const [p1, p2] =
            orders && orders[i] === "desc"
              ? [b[prop], a[prop]]
              : [a[prop], b[prop]];
          acc = p1 > p2 ? 1 : p1 < p2 ? -1 : 0;
        }
        return acc;
      }, 0)
    );
  const games = orderBy(data.games, ["name"], "desc");

  /** instant open games by URL param */
  const getGameId = new URLSearchParams(window.location.search).get("g");
  const getGame = games.find((o) => o.id === getGameId);

  /** join/game url  */
  let joinLink = $state(getGame ? getGame.url : "");
  // follows the join field, but can be set directly to open a game
  let iframeUrl = $derived(joinLink);
  const showIframe = $derived(!!iframeUrl);

  function scrollTo(id) {
    document.getElementById(id).scrollIntoView({
      behavior: "smooth",
    });
  }

  /** show iframe loading new src */
  let iframeLoading = $state(false);
  $effect.pre(() => {
    if (iframeUrl) iframeLoading = true;
  });

  /** imprint and privacy policy, fetched from Directus at build time */
  let legalPage = $state("imprint");
  let legalOpen = $state(false);
  function openLegal(event, page) {
    event.preventDefault();
    legalPage = page;
    legalOpen = true;
  }

  /** Search: format games as search results */
  const s_data = data.games.map((game) => ({
    ...game,
    text: game.name,
    description: game.desc,
  }));
  let s_value = $state("");
  const s_results = $derived.by(() => {
    if (s_value.length === 0) return [];
    const lowerCaseValue = s_value.toLowerCase();
    return s_data.filter(
      (item) =>
        item.text.toLowerCase().includes(lowerCaseValue) ||
        item.description.toLowerCase().includes(lowerCaseValue)
    );
  });
</script>

<Header companyName="Gather.town" platformName="Games">
  {#snippet skipToContent()}
    <SkipToContent />
  {/snippet}

  <HeaderUtilities>
    <!-- Carbon dispatches `select` via createEventDispatcher, which has no callback prop yet -->
    <!-- svelte-ignore event_directive_deprecated -->
    <HeaderSearch
      bind:value={s_value}
      placeholder="Search games"
      results={s_results}
      on:select={(e) => {
        iframeUrl = e.detail.selectedResult.url;
      }}
    />
    <HeaderActionLink
      aria-label="View project on Github"
      icon={LogoGithub}
      href="https://github.com/despokd/gather-games"
      target="_blank"
    />
    <HeaderActionLink
      aria-label="About Kilian Domaratius"
      icon={Information}
      href="https://kdomaratius.de"
      target="_blank"
    />
  </HeaderUtilities>
</Header>

<Content>
  <Grid>
    <Row>
      <Column>
        <h1>Games for gather.town</h1>
        <p>
          Create a new game session and share the link to your friends or enter
          the given link to play in gather.town
        </p>
        <Form
          class="inline-form"
          onsubmit={(e) => {
            e.preventDefault();
            iframeUrl = joinLink;
            scrollTo("anchorEmbedGame");
          }}
        >
          <TextInput
            name="join"
            hideLabel
            labelText="Join game"
            placeholder="Enter link to hosted game"
            bind:value={joinLink}
          />
          <Button type="submit" size="field" icon={Add}>Join</Button>
        </Form>
      </Column>
    </Row>
  </Grid>

  <span id="anchorEmbedGame"></span>
  {#if showIframe}
    <Row class="embedGame-row">
      <Column style="padding: 0;">
        <Button
          icon={Close}
          kind="danger"
          size="small"
          onclick={() => {
            iframeUrl = "";
          }}>Close</Button
        >
        <Button
          icon={Renew}
          kind="secondary"
          size="small"
          onclick={() => (iframeUrl += " ")}>Refresh</Button
        >
        <Button
          icon={Copy}
          kind="secondary"
          size="small"
          onclick={() => navigator.clipboard.writeText(iframeUrl)}
          >Get link</Button
        >
        <div class="iframe-wrapper">
          {#if iframeLoading}
            <div class="embedGame loading-wrapper">
              <Loading withOverlay={false} />
              <p class="game-hint">
                Privacy policy of <strong>{new URL(iframeUrl).hostname}</strong> applies
                to this game.
              </p>
            </div>
          {/if}
          <iframe
            id="embedGame"
            title="game"
            class={["embedGame", iframeLoading && "embedGame-none"]}
            src={iframeUrl}
            onload={() => (iframeLoading = false)}
          ></iframe>
        </div>
        <Button
          kind="secondary"
          icon={Launch}
          size="small"
          href={iframeUrl}
          target="_blank">{iframeUrl}</Button
        >
      </Column>
    </Row>
  {/if}

  <Grid>
    <Row style="margin-top: var(--cds-spacing-06);">
      {#each games as game (game.id)}
        <Column
          sm={4}
          md={8}
          lg={8}
          xlg={4}
          style="margin-bottom: var(--cds-spacing-06);"
        >
          <ClickableTile
            id={"g-" + game.id}
            class="game-tile{game.fav ? ' fav' : ''}"
            onclick={() => {
              iframeUrl = game.url;
              scrollTo("anchorEmbedGame");
            }}
          >
            <div
              class="game-wrapper"
              style="background-image: url('img/g-{game.id}.png');"
            >
              <div>
                <h2>{game.name}</h2>
                <p>{game.desc}</p>
              </div>
              <div>
                <div class="custom-tag-wrapper">
                  <div
                    class="custom-tag"
                    title="{game.players.min} to {game.players
                      .max} players possible"
                  >
                    <User />{game.players.min} - {game.players.max}
                  </div>
                  {#if game.fav}
                    <div class="custom-tag" title="Recommended">
                      <Star />
                    </div>
                  {/if}
                </div>

                <Button
                  icon={Play}
                  size="small"
                  onclick={() => {
                    iframeUrl = game.url;
                    scrollTo("anchorEmbedGame");
                  }}
                >
                  Play
                </Button>
              </div>
            </div>
          </ClickableTile>
          <p class="game-hint">
            Privacy policy of <strong>{new URL(game.url).hostname}</strong> applies
            to this game.
          </p>
        </Column>
      {/each}
    </Row>
  </Grid>
  <Grid>
    <Row>
      <Column>
        <footer>
          &copy; {new Date().getFullYear()} Kilian Domaratius -
          <Link inline href="#imprint" onclick={(e) => openLegal(e, "imprint")}
            >Imprint</Link
          >
          -
          <Link inline href="#privacy" onclick={(e) => openLegal(e, "privacy")}
            >Privacy</Link
          >
        </footer>
      </Column>
    </Row>
  </Grid>
</Content>

<Modal
  passiveModal
  hasScrollingContent
  bind:open={legalOpen}
  modalHeading={legalPage === "imprint" ? "Imprint" : "Privacy"}
>
  <div class="legal">
    <!-- trusted content from our own Directus -->
    {@html legal[legalPage]}
  </div>
</Modal>
