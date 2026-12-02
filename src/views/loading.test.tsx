import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { advanceClock, installFakeClock } from '../test/clock';
import { makeSearchResults, makeShow } from '../test/fixtures';
import { holdSearch, holdShow } from '../test/http';
import { renderApp } from '../test/renderApp';

installFakeClock();

// The two views climb the same ladder, so they are driven through the same
// three tests rather than two sets that have to be kept in step by hand.
const views = [
  {
    view: 'Search View',
    route: '/?q=girls',
    skeletonOf: 'a list of results',
    loadingLabel: /loading search results/i,
    holdTheAnswer: () => holdSearch(makeSearchResults(makeShow({ id: 139, name: 'Girls' }))),
    theAnswerOnScreen: () => screen.findByText('Girls'),
  },
  {
    view: 'Detail View',
    route: '/shows/139',
    skeletonOf: 'a show',
    loadingLabel: /loading show/i,
    holdTheAnswer: () => holdShow(makeShow({ id: 139, name: 'Girls' })),
    theAnswerOnScreen: () => screen.findByRole('heading', { name: 'Girls', level: 1 }),
  },
];

// Every duration is a literal, and the query arrives in the URL, so no debounce
// is mixed into the time being measured.
describe('while a user waits', () => {
  describe.each(views)(
    'the $view',
    ({ route, skeletonOf, loadingLabel, holdTheAnswer, theAnswerOnScreen }) => {
      it('shows nothing new for a wait of under 400ms, so a fast answer never flashes', async () => {
        const answerArrives = holdTheAnswer();

        renderApp(route);
        await advanceClock(300);

        // The request is still outstanding here. Once the answer lands there is
        // no way left to tell whether a loading state flashed on the way.
        expect(screen.queryByRole('status')).not.toBeInTheDocument();

        await answerArrives();

        expect(await theAnswerOnScreen()).toBeVisible();
      });

      it(`shows a skeleton resembling ${skeletonOf} once the wait reaches 400ms`, async () => {
        const answerArrives = holdTheAnswer();

        renderApp(route);
        await advanceClock(400);

        expect(screen.getByRole('status', { name: loadingLabel })).toBeVisible();
        // 400ms is the skeleton's rung, not the slow-connection one.
        expect(screen.queryByText(/your connection seems slow/i)).not.toBeInTheDocument();

        await answerArrives();

        expect(await theAnswerOnScreen()).toBeVisible();
        expect(screen.queryByRole('status', { name: loadingLabel })).not.toBeInTheDocument();
      });

      it('keeps the skeleton and says the connection seems slow at 3s', async () => {
        const answerArrives = holdTheAnswer();

        renderApp(route);
        await advanceClock(3_000);

        expect(screen.getByRole('status', { name: loadingLabel })).toBeVisible();
        expect(screen.getByText(/your connection seems slow/i)).toBeVisible();

        await answerArrives();

        expect(await theAnswerOnScreen()).toBeVisible();
        expect(screen.queryByText(/your connection seems slow/i)).not.toBeInTheDocument();
      });
    },
  );

  it("starts a second search's wait at the bottom of the ladder, not where the first ended", async () => {
    const firstAnswerArrives = holdSearch(makeSearchResults(makeShow({ name: 'Girls' })));

    const { user } = renderApp('/?q=girls');
    await advanceClock(3_000);
    expect(screen.getByText(/your connection seems slow/i)).toBeVisible();
    await firstAnswerArrives();
    expect(await screen.findByText('Girls')).toBeVisible();

    holdSearch(makeSearchResults(makeShow({ name: 'Gilmore Girls' })));
    const field = screen.getByRole('searchbox');
    await user.clear(field);
    // Submitted rather than left to settle, so the debounce stays out of the
    // second wait.
    await user.type(field, 'gilmore{Enter}');

    // The clock has not moved, so the second wait is milliseconds old — a
    // ladder still on the first wait's rung would already be showing its
    // skeleton and its message.
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
