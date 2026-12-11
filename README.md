## My system: RaffleTanaw: Charity Raffle Draw

**Developer:** Chriel Jhon M. Umas-as (BSIT-3C)

### The problem in my own words
Groups in Bagong Tanaw raise funds through raffles written on paper stubs. A number can be given out twice, and buyers cannot see the draw, so they doubt the result. RaffleTanaw records every numbered ticket and shows the winners on a public live page.

### Roles
| Role | What they can do |
| --- | --- |
| Raffle admin | Manage raffles, prizes, sellers and users, and run the draw |
| Ticket seller | Record, edit and delete ticket sales for assigned raffles |
| Buyer | See own tickets and the results |

### Resources (my database tables)
| Resource | Fields |
| --- | --- |
| users | id, name, email, password_hash, role |
| raffles | id, title, draw_date |
| prizes | id, raffle_id, name |
| raffle_sellers | raffle_id, seller_id |
| tickets | id, raffle_id, number, buyer_id, seller_id |
| draws | id, raffle_id, prize_id, ticket_id, note, drawn_at |

### Key feature
Ticket numbers are unique per raffle, and the server picks a random winner per prize without drawing a ticket twice. PHP and MySQL enforce this because anything in React can be changed in the browser.

### Rules (who can do what)
- Only the admin can create raffles and run the draw.
- A seller can record sales only for assigned raffles.
- A buyer sees only their own tickets, plus the public results.
- Tickets are locked once a raffle's draw starts.

### Demo access (password: password)
admin@raffle.test, seller@raffle.test, buyer@raffle.test
# raffletanaw
