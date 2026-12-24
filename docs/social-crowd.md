# How the crowd behaves around each other

The numbers in `crowd.social` (src/core/config.ts) come from studies of real people where one exists. Most were read as abstracts or summaries, not full papers, so treat them as a starting point for tuning.

| In the game | What was found | Source |
| --- | --- | --- |
| More than half of walkers are in company | 55 to 70% of pedestrians in about 1,500 groups were not alone | [Walking behaviour of pedestrian social groups](https://researchwith.njit.edu/en/publications/the-walking-behaviour-of-pedestrian-social-groups-and-its-impact-/) |
| Two side by side, three in a V, four in a U, bigger groups slower | The same shapes, so everyone sees everyone | [Summary](https://sciencedaily.com/releases/2010/04/100413072044.htm) |
| `crew.inStep` | Pairs matched strides in 46% of trials | [Falling into step](https://pmc.ncbi.nlm.nih.gov/articles/PMC1973071) |
| `greet` | People spot, wave, approach, then greet up close | [Greetings](https://utouch.cpsc.ucalgary.ca/docs/HRIGreetings_DIS.pdf) |
| `circle.most` | A conversation holds about four people | [Conversation size](https://www.neuroscience.ox.ac.uk/publications/945657) |
| `laugh.listener` | Speakers laugh 46% more than listeners | [Laughing](https://www.apa.org/monitor/jun06/laughing) |
| `sky` | With 1 person staring up 42% looked, with 15 it was 86% | [Summary](https://www.anecdote.com/?p=16901) |
| `notice` | A clown on a unicycle was seen by 25% on a phone, 51% alone, 61% with music, 71% in pairs | [Summary](https://www.bps.org.uk/research-digest/talking-mobile-phone-youre-less-likely-notice-unicycling-clown) |
| `door` | Doors are held longer for two, and followers speed up | [Summary](https://www.eurekalert.org/news-releases/516478) |
| Friendships between regulars | Freshmen seated together by chance were closer a year later | [Summary](https://www.eurekalert.org/news-releases/606828) |

Goodbyes that do not take, and holding a door for someone much too far away, are jokes of ours.

## What it costs

- The pool never grows. Events, parties and the shuttle borrow people from it.
- Followers in a group skip route finding and steer to a place beside their leader.
- Social decisions are made twice a second. Props, dogs and squirrels are instanced, and nothing is built until it is first needed.
- Sounds are synthesized. The murmur is rendered once, and loops out of earshot are not running.

## Staying out of walls

`src/world/footing.ts` turns the building meshes that stop the player into cells people can ask about: is there a wall here, and what is the floor. It fills in small slices (`crowd.footing.share` of a frame), nearest first. `tests/e2e/crowdFit.ts` compares where people stand with the real triangles (`PLACE=Rand tsx tests/e2e/crowdFit.ts`).
