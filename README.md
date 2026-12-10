# StudHub CSE340 Final Project

## Project Description
StudHub is a mock e-commerce site to simulate buying, selling, and managing 2nd-hand LEGO. It is for anyone who is either interested in buying or selling LEGO sets. Anyone can apply to become a seller, and anyone with an account can buy. Track the progress updates of your order across fulfillment, and leave reviews for the sellers when all is said and done. As this is not a real site, payment and address information is not accepted or saved in any way. This site follows the MVC structure taking advantage of node.js/express and EJS with a PostgreSQL for the database.

## Database ERD

![StudHub Database ERD](docs/studhub-erd.png)

## User Roles
Standard: basic user account necessary for making purchases on site. Abilities include:
- browse/checkout listings
- view order progress/history
- create/edit/delete reviews on sellers from verified purchases
- apply to become a seller
- access dashboard with basic user information

Vendor: role required to sell on the site. Abilities include:
- abilies of standard user
- create listings and update inventory
- manage fulfillment progress through dashboard for each item sold

Admin: role required to manage overall status of the app. Abilities include:
- abilities of standard user
- creating/editing/deleting messages to users
- editing user account information (include account deactivation)
- approving/deleting seller reviews
- approving/rejecting seller applications

## Test Account Credentials
Standard User: seed.buyer@studhub.test

Vendor: seed.vendor@studhub.test

Admin: seed.admin@studhub.test

All three seeded accounts use the shared test password supplied for the project. The password is intentionally not listed in this README.

## Known Limitations
- Admin currently do not see site statistics regarding revenue or current active listings
- Admin cannot manage listings directly
- Sellers cannot delete listings or edit data other than inventory
- Users cannot input payment/shipping information and they cannot message sellers directly, preventing commerce
- Older orders created before status history was added have no history entries

I really think the site could benefit from direct messaging. That would allow users to pay for orders via other agreed-upon methods, like Venmo. Address information could also be handled through this method, though I'm not sure it's the most secure.

## Setup Instructions
1. Install dependencies: `npm install`
2. Create/configure the PostgreSQL database
3. Add .env variables: 
- PORT
- NODE_ENV
- DATABASE_URL
- SESSION_SECRET
- Set `SEED_DATABASE=true` for the first startup to create seed data. Afterward, set it to `false` and restart the server.
4. Start the app: `npm run dev`, schema.sql runs automatically on server startup
5. Test account emails/roles

## Project URL
Render: https://studhub.onrender.com/

