import { defineAsyncComponent } from 'vue'
import Banner from './Banner.vue'
import HomeVideo from './HomeVideo.vue'
import TopSection from './TopSection.vue'

// Hero + first-fold blocks load eagerly; everything else is split into route-level chunks.
const lazy = (loader) => defineAsyncComponent({ loader, delay: 0 })

const Stats = lazy(() => import('./Stats.vue'))
const WhyERPExtra = lazy(() => import('./WhyERPExtra.vue'))
const Industries = lazy(() => import('./Industries.vue'))
const Features = lazy(() => import('./Features.vue'))
const HowWeWork = lazy(() => import('./HowWeWork.vue'))
const ClientTrust = lazy(() => import('./ClientTrust.vue'))
const ClientMessage = lazy(() => import('./ClientMessage.vue'))
const EndSection = lazy(() => import('./EndSection.vue'))
const PlatformCards = lazy(() => import('./PlatformCards.vue'))
const BuildYourERP = lazy(() => import('./BuildYourERP.vue'))
const IndustryBlueprintSection = lazy(() => import('./IndustryBlueprintSection.vue'))
const IndustryHub = lazy(() => import('./IndustryHub.vue'))
const IndustryMatrix = lazy(() => import('./IndustryMatrix.vue'))
const IndustrySection = lazy(() => import('./IndustrySection.vue'))
const ModulesCardsSection = lazy(() => import('./ModulesCardsSection.vue'))
const HowWeWorkCards = lazy(() => import('./HowWeWorkCards.vue'))
const EndToEndProcess = lazy(() => import('./EndToEndProcess.vue'))
const SuccessStories = lazy(() => import('./SuccessStories.vue'))
const ClientDirectory = lazy(() => import('./ClientDirectory.vue'))
const GlobarReach = lazy(() => import('./GlobarReach.vue'))
const PartnershipTiers = lazy(() => import('./PartnershipTiers.vue'))
const PartnersList = lazy(() => import('./PartnersList.vue'))
const WhyPartnerWithUs = lazy(() => import('./WhyPartnerWithUs.vue'))
const JoinTheNetwork = lazy(() => import('./JoinTheNetwork.vue'))
const ResourceSection = lazy(() => import('./ResourceSection.vue'))
const VideoTutorials = lazy(() => import('./VideoTutorials.vue'))
const Downloads = lazy(() => import('./Downloads.vue'))
const GetInTouch = lazy(() => import('./GetInTouch.vue'))
const LiveDemo = lazy(() => import('./LiveDemo.vue'))
const CommonQuestions = lazy(() => import('./CommonQuestions.vue'))
const PrivacyPolicy = lazy(() => import('./PrivacyPolicy.vue'))

/** Page Builder block type names → Vue section components */
export const sectionComponents = {
  Banner,
  'Home Video': HomeVideo,
  Stats,
  'Why ERPExtra': WhyERPExtra,
  Industries,
  Features,
  'How We Work': HowWeWork,
  'Client Trust': ClientTrust,
  'Client Message': ClientMessage,
  'End Section': EndSection,
  'Top Section': TopSection,
  'Platform Cards': PlatformCards,
  'Build Your ERP': BuildYourERP,
  'Industry Hub': IndustryHub,
  'Industry Matrix': IndustryMatrix,
  'Industry Blueprint': IndustryBlueprintSection,
  'Industry Section': IndustrySection,
  'Modules Cards Section': ModulesCardsSection,
  'How We Work Cards': HowWeWorkCards,
  'End to End Process': EndToEndProcess,
  'Success Stories': SuccessStories,
  'Client Directory': ClientDirectory,
  'Globar Reach': GlobarReach,
  'Partnership Tiers': PartnershipTiers,
  'Partners List': PartnersList,
  'Why Partner With Us': WhyPartnerWithUs,
  'Join the Network': JoinTheNetwork,
  'Resource Section': ResourceSection,
  'Video Tutorials': VideoTutorials,
  Downloads,
  'Get in Touch': GetInTouch,
  'Live Demo': LiveDemo,
  'Common Questions': CommonQuestions,
  'Privacy Policy': PrivacyPolicy,
}

export default sectionComponents
