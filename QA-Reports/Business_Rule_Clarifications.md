# Decisions to confirm before treating behaviour as a defect

- **Seller removal**. T225 removed a seller. Search still returned the listing and the contact action reported that details were unavailable. Decide whether to archive, transfer or retain the listing. The passing check records the observed state only.
- **Price ordering**. Sorting is by regularPrice. Cards display the reduced price for offers. Should buyers see discounted properties ordered by the amount payable? The search oracle used regular price.
- **Guest access**. A guest can browse properties and see individual blog posts. The blog index requires login. A guest cannot contact the owner from the listing. Confirm which pages and contact actions should require membership.
- **Repeating a delete**. All four admin endpoints returned HTTP 200 for an absent record in T210. Decide between idempotent success and a missing-record message.
- **Duplicates**. Identical photos can be uploaded multiple times. Double clicks were checked for properties and enquiries. Decide whether intentional repeat submissions with identical content are allowed.
- **Content**. Confirm description, address, post and enquiry length limits, whether posts need an image, whether titles should accept all scripts and how a renamed article URL should behave. D09 concerns the server error regardless of the chosen title policy.
- **Administration**. Confirm whether admins should see one another's posts. The dashboard fetches posts by current admin. There are no separate totals widgets or dashboard search controls to test.
- **Existing scope**. Google authentication, removing an avatar without replacement, a dedicated mobile-menu toggle and a separate cancel-edit button are absent. They were not counted as failed tests. The two profile URLs share a component. The six upload entry points are five distinct implementations.
- **Validation baseline**. Listing bounds follow the actual HTML controls, whole-number steps and offer comparison. Blank required values are interpreted after trimming. Invalid input should receive a client error without persistence. Exact codes can be standardized during remediation.
