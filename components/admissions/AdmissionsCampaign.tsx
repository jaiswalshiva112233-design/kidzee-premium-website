"use client";

import Image from "next/image";
import { useState } from "react";
import type { WebsiteTeamMember } from "@/lib/sanity/team";
import Link from "next/link";
import { ArrowRight, BookOpen, CalendarCheck, Check, Heart, MapPin, MessageCircle, Phone, Sun, Users, Utensils } from "lucide-react";
import AdmissionForm from "@/components/AdmissionForm";
import CampaignParentVideo from "./CampaignParentVideo";
import type { CampaignParentReview } from "@/lib/website/parentReviews";
import CampaignMap from "./CampaignMap";
import AdmissionsOfferTerms from "./AdmissionsOfferTerms";
import { earlyStartOffer } from "@/lib/website/admissionsSession";
import { useSiteContact } from "@/components/SiteContactProvider";
import styles from "./AdmissionsCampaign.module.css";
import { admissionsCampaignFaqs, campaignPortraitUrl, type AdmissionsMessageTheme } from "@/lib/website/admissionsCampaign";


type AdmissionsCampaignProps = {
  teamMembers?: WebsiteTeamMember[];
  parentReviewVideos?: CampaignParentReview[];
  initialProgramme?: string;
  initialEnquiryType?: string;
  landingPageId?: string;
  landingVariantId?: string;
  growthExperimentId?: string;
  messageTheme?: AdmissionsMessageTheme;
};

const programmes = [
  { name: "Playgroup", age: "2–3 years", time: "9:30 AM–12:30 PM", description: "Feeling comfortable with teachers, friends and a new routine.", playDescription: "A familiar song can help your child feel at home with a new teacher." },
  { name: "Nursery", age: "3–4 years", time: "9:30 AM–12:30 PM", description: "Building language, independence and early concepts through play.", playDescription: "Children practise asking for a turn, sharing materials and telling stories together." },
  { name: "Junior KG (LKG)", age: "4–5 years", time: "9:30 AM–1:00 PM", description: "Growing confidence with early reading, writing and numbers.", playDescription: "Counting objects and listening for letter sounds turn early maths and reading into games." },
  { name: "Senior KG (UKG)", age: "5–6 years", time: "9:30 AM–1:00 PM", description: "Strengthening skills and independence for primary school.", playDescription: "Group activities give children practice following instructions and speaking up with friends." },
] as const;

const parentReviews = [
  { name: "Shivam Kumar", quote: "The staff takes excellent care of children and keeps parents updated regularly." },
  { name: "Thakur Sapna", quote: "Kidzee provides a happy and safe environment for children, and I am very satisfied as a mother." },
] as const;

export default function AdmissionsCampaign({
  teamMembers = [],
  parentReviewVideos = [],
  initialProgramme = "",
  initialEnquiryType = "SCHOOL_VISIT",
  landingPageId = "",
  landingVariantId = "",
  growthExperimentId = "",
  messageTheme = "preschool",
}: AdmissionsCampaignProps) {
  const site = useSiteContact();
  const reviewsUrl = "https://www.google.com/maps/search/?api=1&query=Kidzee+Sector+12+Dwarka&query_place_id=ChIJW0OoVsUbDTkRAh71PzTvcHA";
  const [enquiryIntent, setEnquiryIntent] = useState(initialEnquiryType === "FEES" ? "CALLBACK" : initialEnquiryType);
  const [whatsAppFirst, setWhatsAppFirst] = useState(false);
  const [programmeInterest, setProgrammeInterest] = useState(initialEnquiryType === "DAYCARE" ? "DAYCARE" : initialProgramme);
  const isDaycare = programmeInterest === "DAYCARE" || enquiryIntent === "DAYCARE";
  const isPlaySchool = !isDaycare && messageTheme === "play-school";
  function chooseService(daycare: boolean) {
    setWhatsAppFirst(false);
    setProgrammeInterest(daycare ? "DAYCARE" : programmeInterest === "DAYCARE" ? "" : programmeInterest);
    setEnquiryIntent(daycare ? "DAYCARE" : "SCHOOL_VISIT");
  }
  function changeProgramme(value: string) {
    setProgrammeInterest(value);
    if (value === "DAYCARE") setEnquiryIntent("DAYCARE");
    else if (enquiryIntent === "DAYCARE") setEnquiryIntent("SCHOOL_VISIT");
  }
  function chooseEnquiry(value: string) {
    setWhatsAppFirst(false);
    setEnquiryIntent(value);
  }
  function requestWhatsApp() {
    setWhatsAppFirst(true);
    setEnquiryIntent(isDaycare ? "DAYCARE" : "CALLBACK");
    document.getElementById("admission-enquiry")?.scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById("parentName")?.focus({ preventScroll: true });
  }
  const [formFocused, setFormFocused] = useState(false);
  const heroPhoto = (
    <figure className={styles.heroPhoto} data-play={isPlaySchool || undefined}>
      <Image
        src={isPlaySchool ? "/images/landing/kidzee-ball-pool-play.jpg" : "/images/landing/kidzee-creative-learning.jpg"}
        alt={isPlaySchool ? "Two children playing in the ball pool at Kidzee Sector 12B, Dwarka" : "Children making leaf collages at Kidzee Sector 12B, Dwarka"}
        width={1024}
        height={768}
        sizes="(max-width: 767px) calc(100vw - 32px), (max-width: 1200px) 52vw, 620px"
        preload
      />
      <figcaption className={isDaycare ? styles.photoNote : styles.trialNote}>
        {isDaycare ? "A real moment at our Sector 12B centre" : <><CalendarCheck size={17} aria-hidden="true" />3-day trial after your visit</>}
      </figcaption>
    </figure>
  );
  const daycareSection = (
        <section id="daycare" className={styles.section} aria-labelledby="daycare-heading">
          <div className={styles.wrap + " " + styles.daycareGrid}>
            <div>
              <p className={styles.eyebrow}>Afternoons at Kidzee Sector 12B</p>
              <h2 id="daycare-heading" className={styles.heading}>Daycare in Dwarka Sector 12.<br />From 12:30 PM to 7:00 PM.</h2>
              <p className={styles.intro}>Monday to Saturday. Continue after preschool, join after another school, or ask about selected-day and occasional care. Our team confirms a routine suited to your child and current availability.</p>
              <ul className={styles.visitList}>
                <li><Check size={18} aria-hidden="true" />Rest or quiet time, stories, art and supervised play.</li>
                <li><Check size={18} aria-hidden="true" />Homework support for school-going children.</li>
                <li><Check size={18} aria-hidden="true" />Discuss lunch, evening snacks and authorised pickup with our team.</li>
              </ul>
              <a href="#admission-enquiry" onClick={() => chooseService(true)} className={styles.button}>Enquire About Daycare <ArrowRight size={17} aria-hidden="true" /></a>
              <p className={styles.micro}>Daycare transport is not available. Contact admissions to discuss programme details.</p>
            </div>
            <figure className={styles.daycarePhoto}><Image src="/images/daycare/daycare-main.jpg" alt="A child working on an activity during daycare at Kidzee Sector 12 Dwarka" width={720} height={1280} sizes="(max-width: 767px) calc(100vw - 32px), 400px" /><figcaption>A real daycare moment at our centre</figcaption></figure>
          </div>
        </section>
  );

  return (
    <div className={styles.page}>
      <a className={styles.skip} href="#admissions-main">Skip to main content</a>
      <header className={styles.header}>
        <div className={styles.wrap + " " + styles.headerInner}>
          <Link href="/" className={styles.identity} aria-label="Kidzee Sector 12 Dwarka home">
            <Image src="/images/kidzee-logo.png" alt="Kidzee" width={146} height={72} className={styles.logo} />
            <span className={styles.centre}>Sector 12B<br />Dwarka, New Delhi</span>
          </Link>
          <div className={styles.headerActions}>
            <a href={"tel:" + site.phone} className={styles.phone}>
              <Phone size={17} aria-hidden="true" /><span>{site.phoneDisplay}</span>
            </a>
            <a href="#admission-enquiry" onClick={() => chooseEnquiry("SCHOOL_VISIT")} className={styles.button}>Book a School Visit <ArrowRight size={16} aria-hidden="true" /></a>
          </div>
        </div>
      </header>

      <main id="admissions-main">
        <section className={styles.hero} data-school={!isDaycare || undefined} aria-labelledby="admissions-heading">
          <div className={styles.wrap + " " + styles.heroGrid}>
            <div className={styles.heroCopy}>
              {isDaycare && <div className={styles.session}>DAYCARE · MONDAY TO SATURDAY</div>}
              <div className={styles.services} role="group" aria-label="Choose preschool or daycare">
                <button type="button" aria-pressed={!isDaycare} onClick={() => chooseService(false)}>Preschool</button>
                <button type="button" aria-pressed={isDaycare} onClick={() => chooseService(true)}>Daycare from 12:30 PM</button>
              </div>
              {!isDaycare && <p className={styles.schoolSession}>Admissions 2027–28 <span>·</span> Ages 2–6</p>}
              <h1 id="admissions-heading" className={styles.title}>
                {isDaycare ? "Daycare in " : messageTheme === "play-school" ? "Play School in " : "Preschool in "}<span>Dwarka Sector 12.</span>
              </h1>
              <p className={styles.lead}>
                {isDaycare ? "A familiar place for rest, play and an unhurried afternoon. Monday to Saturday, 12:30 PM–7:00 PM." : isPlaySchool ? "Starting play school? In Playgroup, one adult cares for every 8 children as they settle in." : "Your child gets individual attention with one adult for every 8 children in Playgroup and every 10 in Nursery and KG."}
              </p>
              <a href="#admission-enquiry" onClick={() => chooseEnquiry(isDaycare ? "DAYCARE" : "SCHOOL_VISIT")} className={styles.button}>{isDaycare ? "Book a Centre Visit" : "Book a School Visit"} <ArrowRight size={17} aria-hidden="true" /></a>
              {!isDaycare && heroPhoto}
            </div>
            <div id="ad-enquiry" className={styles.formColumn} onFocusCapture={() => setFormFocused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFormFocused(false); }}>
              <AdmissionForm
                compact
                campaignIntent
                programme={programmeInterest}
                onProgrammeChange={changeProgramme}
                enquiryType={enquiryIntent}
                onEnquiryTypeChange={chooseEnquiry}
                autoOpenWhatsApp={false}
                whatsAppFirst={whatsAppFirst}
                onWhatsAppRequest={requestWhatsApp}
                initialProgramme={initialProgramme}
                initialEnquiryType={initialEnquiryType}
                landingPageId={landingPageId}
                landingVariantId={landingVariantId}
                growthExperimentId={growthExperimentId}
                badgeText={isDaycare ? "DAYCARE ENQUIRY" : "ADMISSIONS 2027–28"}
                title={isDaycare ? "Book a Daycare Visit" : "Book a School Visit"}
                privacyText="Your details go directly to our centre team to arrange your visit or answer your questions."
                handoffText="We will contact you to discuss your enquiry. Continuing on WhatsApp after submitting is optional."
              />
            </div>
            <div className={styles.heroDetails}>
              <ul className={styles.heroBenefits} aria-label={isDaycare ? "Daycare benefits" : "Preschool benefits"}>
                <li><Check size={16} aria-hidden="true" /><span>{isDaycare ? "After-preschool, selected-day & occasional care" : isPlaySchool ? "Meet the teacher and talk through your child’s first drop-off." : "Explore how children learn through play with Kidzee’s Péntemind curriculum."}</span></li>
                <li><Check size={16} aria-hidden="true" /><span>{isDaycare ? "Quiet time, activities & homework support" : "Vegetarian preschool breakfast included"}</span></li>
              </ul>
              <div className={styles.heroOffer}>
                {isDaycare ? <><strong>Daycare from 12:30 PM to 7:00 PM</strong><span>Tell us your preferred days and pickup time.</span><small><a href="#daycare">Explore our daycare routine</a></small></> : <><strong>30% Off Annual Charges</strong><span>Tuition Begins in March · Summer Camp Included</span><small>For eligible preschool admissions. <a href="#offer-terms">Read offer terms</a></small></>}
              </div>
              <nav className={styles.quickLinks} aria-label="Explore the centre">
                <a href="#programmes">Ages &amp; school timings</a>
                <a href="#reviews">Parent video &amp; reviews</a>
                <a href="#centre-location"><MapPin size={16} aria-hidden="true" />Location &amp; directions</a>
              </nav>
            </div>
            {isDaycare && heroPhoto}
          </div>
        </section>

        <section className={styles.trustStrip} aria-label="At a glance">
          <div className={styles.wrap + " " + styles.trustGrid}>
            {isDaycare ? <>
              <div className={styles.trustItem}><CalendarCheck size={24} aria-hidden="true" /><div>Monday to Saturday<small>12:30 PM–7:00 PM</small></div></div>
              <div className={styles.trustItem}><Heart size={24} aria-hidden="true" /><div>A familiar afternoon routine<small>Rest, activities and supervised play</small></div></div>
              <div className={styles.trustItem}><Users size={24} aria-hidden="true" /><div>Parent-approved pickup<small>Discuss authorised adults with our team</small></div></div>
              <div className={styles.trustItem}><MapPin size={24} aria-hidden="true" /><div>Sector 12B, Dwarka<small>Visit to discuss your child’s needs</small></div></div>
            </> : <>
              <div className={styles.trustItem}><Users size={24} aria-hidden="true" /><div>Individual attention<small>Adult-child ratio: Playgroup 1:8 · Nursery to UKG 1:10</small></div></div>
              <div className={styles.trustItem}><BookOpen size={24} aria-hidden="true" /><div>Learning through play<small>Kidzee&apos;s Péntemind approach</small></div></div>
              <div className={styles.trustItem}><Utensils size={24} aria-hidden="true" /><div>Preschool breakfast included<small>Freshly cooked vegetarian meals</small></div></div>
              <div className={styles.trustItem}><Heart size={24} aria-hidden="true" /><div>Support beyond preschool<small>Daycare · 12:30 PM–7:00 PM</small></div></div>
            </>}
          </div>
        </section>

        {isDaycare ? daycareSection : null}

        <section className={styles.section}>
          <div className={styles.wrap}>
            <p className={styles.eyebrow}>{isPlaySchool ? "Your child’s first days" : "From a first hello to school readiness"}</p>
            <h2 id="programmes" style={{scrollMarginTop:100}} className={styles.heading}>{isPlaySchool ? "What does play school look like at each age?" : "Playgroup, Nursery & KG Admissions in Dwarka"}</h2>
            <p className={styles.intro}>{isPlaySchool ? "Visit our Sector 12B classrooms to see where your child will play, make friends and settle in. Classes run Monday to Friday. Ages are a guide." : "Monday to Friday at our Sector 12B centre. These age groups are a guide. We also discuss your child’s readiness and previous experience."}</p>
            <div className={styles.programmes}>
              {programmes.map((programme) => (
                <article key={programme.name} className={styles.programme}>
                  <small>{programme.age}</small><strong>{programme.name}</strong><p>{isPlaySchool ? programme.playDescription : programme.description}</p><p className={styles.programmeTime}>{programme.time}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.section + " " + styles.soft}>
          <div className={styles.wrap}>
            <div className={styles.sectionTop}>
              <div id="reviews" style={{scrollMarginTop:100}}><p className={styles.eyebrow}>From families at our centre</p><h2 className={styles.heading}>Parents notice the everyday things.</h2></div>
              <a href={reviewsUrl} target="_blank" rel="noopener noreferrer" className={styles.termsLink}>Read current Google reviews <ArrowRight size={14} aria-hidden="true" /></a>
            </div>
            {parentReviewVideos.length > 0 ? <div className={styles.parentStory}>
              <CampaignParentVideo reviews={parentReviewVideos} />
              <div><h3>Real parents. Their own words.</h3><p>Choose a review to hear a family&apos;s experience at our centre. Then visit with your child, meet our team and ask the questions that matter to you.</p><a href="#admission-enquiry" onClick={() => chooseEnquiry("SCHOOL_VISIT")} className={styles.button + " " + styles.secondary}>Meet the Team <ArrowRight size={16} aria-hidden="true" /></a></div>
            </div> : null}
            <div className={styles.quotes}>
              {parentReviews.map((review) => (
                <figure className={styles.quote} key={review.name}>
                  <blockquote>“{review.quote}”</blockquote>
                  <figcaption>{review.name}<span>Google review excerpt</span></figcaption>
                </figure>
              ))}
            </div>
            <p className={styles.reviewNote}>Short excerpts from this centre&apos;s public Google reviews. Open Google reviews to read the full context.</p>
          </div>
        </section>

        {!isDaycare ? <section id="january-start" className={styles.section + " " + styles.soft} style={{ scrollMarginTop: 100 }}>
          <div className={styles.wrap}>
            <p className={styles.eyebrow}>Preschool · Early Start Advantage</p>
            <h2 className={styles.heading}>A gentler start to the 2027–28 session.</h2>
            <p className={styles.intro}>
              {earlyStartOffer.introduction}
            </p>
            <div className={styles.offer}>
              <article className={styles.offerCell}>
                <p className={styles.offerNumber}>30%</p>
                <p className={styles.offerLabel}>off annual charges</p>
                <p>For preschool admissions to the 2027–28 session.</p>
              </article>
              <article className={styles.offerCell}>
                <Heart size={27} className={styles.offerIcon} aria-hidden="true" />
                <h3 className={styles.offerLabel}>Tuition Begins in March</h3>
                <p>January 2027 starters have January and February to settle in. December admissions for a January start are included.</p>
              </article>
              <article className={styles.offerCell}>
                <Sun size={27} className={styles.offerIcon} aria-hidden="true" />
                <h3 className={styles.offerLabel}>Summer Camp Included</h3>
                <p>For eligible preschool enrolments. The centre will share the camp schedule.</p>
              </article>
            </div>
            <AdmissionsOfferTerms />
          </div>
        </section> : null}

        {teamMembers.length > 0 ? (
          <section className={styles.section} aria-labelledby="admissions-team-heading">
            <div className={styles.wrap + " " + styles.teamGrid}>
              <div>
                <p className={styles.eyebrow}>Meet the people behind the care</p>
                <h2 id="admissions-team-heading" className={styles.heading}>A familiar face.<br />A conversation that matters.</h2>
                <p className={styles.intro}>Meet our centre team, share what your child needs and ask how we support the first days of preschool.</p>
                <Link href="/about#team" className={styles.termsLink}>Get to know our team <ArrowRight size={15} aria-hidden="true" /></Link>
              </div>
              <div className={styles.teamCards}>
                {[...teamMembers].sort((a, b) => Number(/director|head|principal/i.test(b.role)) - Number(/director|head|principal/i.test(a.role))).slice(0, 2).map((member) => (
                  <article key={member._id} className={styles.teamCard}>
                    {member.imageUrl ? <Image src={campaignPortraitUrl(member.imageUrl)} alt={member.photoAlt || member.name} width={360} height={400} sizes="(max-width: 767px) 44vw, 240px" /> : null}
                    <div><h3>{member.name}</h3><p>{member.role}</p>{member.qualification ? <small>{member.qualification}</small> : null}</div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <section className={styles.section + " " + styles.soft}>
          <div className={styles.wrap}>
            <div className={styles.sectionTop}>
              <div><p className={styles.eyebrow}>Inside Kidzee Sector 12B</p><h2 id="centre-photos" style={{scrollMarginTop:100}} className={styles.heading}>A closer look at where<br />the little discoveries happen.</h2></div>
              <a href="#admission-enquiry" onClick={() => chooseEnquiry("SCHOOL_VISIT")} className={styles.button + " " + styles.secondary}>See It in Person <ArrowRight size={16} aria-hidden="true" /></a>
            </div>
            <div className={styles.gallery}>
              <figure><Image src="/images/landing/kidzee-modern-classroom.jpg" alt="Activity classroom at Kidzee Sector 12 Dwarka" width={900} height={675} sizes="(max-width: 767px) 100vw, 40vw" /><figcaption>Space to learn and create</figcaption></figure>
              <figure><Image src="/images/landing/kidzee-indoor-turf-play.webp" alt="Indoor turf play area at Kidzee Sector 12 Dwarka" width={900} height={675} sizes="(max-width: 767px) 50vw, 30vw" /><figcaption>Room to move and play</figcaption></figure>
              <figure><Image src="/images/landing/kidzee-sensory-ball-pool.jpg" alt="Soft ball-pool play area at Kidzee Sector 12 Dwarka" width={900} height={675} sizes="(max-width: 767px) 50vw, 30vw" /><figcaption>Play that invites exploration</figcaption></figure>
            </div>
            <p className={styles.reviewNote}>Photographs from our centre. Visit to see the current classroom and play arrangements.</p>
          </div>
        </section>

        {!isDaycare ? daycareSection : null}

        <section id="centre-location" className={styles.section}>
          <div className={styles.wrap + " " + styles.visit}>
            <div>
              <p className={styles.eyebrow}>Your first visit</p>
              <h2 className={styles.heading}>Bring your questions.<br />Bring your child.</h2>
              <p className={styles.intro}>You don&apos;t have to decide on the first visit. We&apos;ll walk you through the spaces, explain the routine and help you picture your child&apos;s day here.</p>
              <ul className={styles.visitList}>
                {["Meet the centre team and see the classrooms.", "Discuss your child's age, routine and settling needs.", "Discuss the programme, settling-in and approved offer terms."].map((item) => <li key={item}><Check size={18} aria-hidden="true" />{item}</li>)}
              </ul>
              <a href="#admission-enquiry" onClick={() => chooseEnquiry("SCHOOL_VISIT")} className={styles.button}>Arrange My School Visit <ArrowRight size={17} aria-hidden="true" /></a>
            </div>
            <aside className={styles.address}>
              <MapPin size={27} aria-hidden="true" />
              <h3>Kidzee Sector 12, Dwarka</h3>
              <p>{site.address}</p>
              <p>Visits by appointment. Call our team for a convenient time.</p>
              <a href={"tel:" + site.phone}>{site.phoneDisplay}</a><br />
              <a href={site.map} target="_blank" rel="noopener noreferrer" className={styles.button + " " + styles.secondary}>Get Directions <ArrowRight size={16} aria-hidden="true" /></a>
              <CampaignMap embedUrl={site.mapEmbed} directionsUrl={site.map} />
            </aside>
          </div>
        </section>

        <section className={styles.section + " " + styles.soft}>
          <div className={styles.wrap}>
            <div className={styles.faqGrid}>
              <div><p className={styles.eyebrow}>A few practical questions</p><h2 className={styles.heading}>Clear answers before you visit.</h2><p className={styles.intro}>Call us if you would rather talk it through. We&apos;ll explain what applies to your child.</p></div>
              <div>
                {!isDaycare && <details className={styles.faq}>
                  <summary>{isPlaySchool ? "Can my child try play school before we enrol?" : "How do I arrange a three-day preschool trial?"}</summary>
                  <p>After your school visit, ask our centre team to schedule a three-day trial. Your child can meet the teachers and try the classroom routine before enrolment. Dates and timings depend on classroom availability.</p>
                </details>}
                {admissionsCampaignFaqs.filter((faq) => !isDaycare || !("preschoolOnly" in faq && faq.preschoolOnly)).map((faq) => <details className={styles.faq} key={faq.question}><summary>{faq.question}</summary><p>{faq.answer}</p></details>)}
              </div>
            </div>
          </div>
        </section>

        <section className={styles.closing}>
          <div className={styles.wrap + " " + styles.closingInner}>
            <div><h2 className={styles.heading}>Come and get a feel for your child&apos;s first school.</h2><p>Meet us at Kidzee Sector 12B, Dwarka. We&apos;ll take it from there, together.</p></div>
            <a href="#admission-enquiry" onClick={() => chooseEnquiry("SCHOOL_VISIT")} className={styles.button + " " + styles.yellow}>Book a School Visit <ArrowRight size={17} aria-hidden="true" /></a>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.wrap + " " + styles.footerInner}>
          <div><strong>Kidzee Sector 12, Dwarka</strong><br />Admissions 2027–28 · {site.addressShort}</div>
          <nav className={styles.footerLinks} aria-label="Useful links">
            <Link href="/">Our Website</Link><Link href="/privacy-policy">Privacy Policy</Link><Link href="/terms">Terms of Use</Link>
          </nav>
        </div>
      </footer>
      <nav className={styles.mobileBar} aria-label="Contact admissions" hidden={formFocused}>
        <a href={"tel:" + site.phone} className={styles.button + " " + styles.secondary}><Phone size={17} aria-hidden="true" />Call</a>
        <a href="#admission-enquiry" onClick={requestWhatsApp} className={styles.button + " " + styles.secondary}><MessageCircle size={17} aria-hidden="true" />WhatsApp</a>
        <a href="#admission-enquiry" onClick={() => chooseEnquiry("SCHOOL_VISIT")} className={styles.button}><CalendarCheck size={17} aria-hidden="true" />Book Visit</a>
      </nav>
    </div>
  );
}

