/**
 * Registers every content resource's OpenAPI schemas + paths into the shared
 * registry. Imported for its side effects by `document.ts`, alongside the
 * existing events registration (`./schemas`, `./paths`). The shared
 * `ErrorResponse` component and bearer scheme are passed through so nothing is
 * registered twice.
 */

import type { OpenApiContext } from "@/lib/crud/crud-openapi";
import { registerCampaignsOpenApi } from "@/modules/campaigns";
import { registerCommunityFeaturesOpenApi } from "@/modules/community-features";
import { registerContactOpenApi } from "@/modules/contact";
import { registerFaqOpenApi } from "@/modules/faq";
import { registerMailConfigOpenApi } from "@/modules/mail-config";
import { registerInquiryTypesOpenApi } from "@/modules/inquiry-types";
import { registerMembersOpenApi } from "@/modules/members";
import { registerPostsOpenApi } from "@/modules/posts";
import { registerSectionsOpenApi } from "@/modules/sections";
import { registerSiteConfigOpenApi } from "@/modules/site-config";
import { registerSocialLinksOpenApi } from "@/modules/social-links";
import { registerSponsorsOpenApi } from "@/modules/sponsors";
import { registerSubscribersOpenApi } from "@/modules/subscribers";
import { registerTestimonialsOpenApi } from "@/modules/testimonials";
import { BEARER, registry } from "./registry";
import { ErrorResponseSchema } from "./schemas";

const ctx: OpenApiContext = { registry, bearer: BEARER, errorResponse: ErrorResponseSchema };

registerTestimonialsOpenApi(ctx);
registerCommunityFeaturesOpenApi(ctx);
registerFaqOpenApi(ctx);
registerSocialLinksOpenApi(ctx);
registerInquiryTypesOpenApi(ctx);
registerSponsorsOpenApi(ctx);
registerMembersOpenApi(ctx);
registerPostsOpenApi(ctx);
registerSiteConfigOpenApi(ctx);
registerSectionsOpenApi(ctx);
registerContactOpenApi(ctx);
registerSubscribersOpenApi(ctx);
registerCampaignsOpenApi(ctx);
registerMailConfigOpenApi(ctx);
