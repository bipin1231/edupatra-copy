<script setup lang="ts">
const appConfig = useAppConfig()
const siteName = appConfig.siteName
applyPageSeo({
  title: 'Privacy Policy',
  description: `Privacy Policy for ${siteName}`,
  jsonLdType: 'WebPage',
})
</script>

<template>
  <div class="max-w-2xl mx-auto p-6 mt-10 mb-24">
    <h1 class="text-3xl font-semibold mb-8 text-center text-accent">
      Privacy Policy
    </h1>

    <section class="mb-8">
      <h2 class="text-xl font-semibold text-accent mb-2">
        1. General Overview
      </h2>
      <p class="mb-2">
        This Privacy Policy outlines how this website handles information. The fundamental principle of this site is privacy:
        <span class="font-bold text-accent-dark dark:text-accent">we do not sell or rent your personal data, or collect for these purposes.</span>
      </p>
    </section>

    <section class="mb-8">
      <h2 class="text-xl font-semibold text-accent mb-2">
        2. Data Collection
      </h2>
      <p class="mb-2">
        We do not request personal information such as names, emails, or phone numbers unless you voluntarily provide them via a contact link or user registration if any. User registration enables us to render some services which are not available to anonymous users, such as admin dashboard for content management.
      </p>

      <h3 class="text-lg font-medium mt-4 mb-1 text-accent">
        Server Logs and Security
      </h3>
      <p class="mb-2">
        While this website does not collect data directly, the third-party infrastructure used to host and deliver this content automatically processes certain technical data to ensure security and performance. This includes:
      </p>
      <ul class="list-disc list-inside ml-4 mb-2">
        <li>Internet Protocol (IP) address</li>
        <li>Browser type and version</li>
        <li>Time of visit</li>
        <li>Request details</li>
      </ul>
      <p class="mb-2">
        This data is processed at the network edge for the limited purposes of preventing abuse (such as DDoS attacks) and diagnosing technical issues. It is generally not retained longer than necessary for security purposes.
      </p>
    </section>

    <section class="mb-8">
      <h2 class="text-xl font-semibold text-accent mb-2">
        3. Cookies
      </h2>
      <p class="mb-2">
        This website does not use advertising, tracking, or analytics cookies.
      </p>
      <p class="mb-2">
        However, the hosting infrastructure may place strictly necessary
        <span class="italic">"technical cookies"</span> on your device. These are used solely for security verification and network management (e.g., to distinguish between human visitors and automated bots). These cookies do not track your activity across other websites.
      </p>
    </section>

    <section class="mb-8">
      <h2 class="text-xl font-semibold text-accent mb-2">
        4. Third-Party Links
      </h2>
      <p class="mb-2">
        This website may contain links to external sites. We are not responsible for the content or privacy practices of those external sites.
      </p>
    </section>

    <section>
      <h2 class="text-xl font-semibold text-accent mb-2">
        5. Contact
      </h2>
      <p>
        If you have specific concerns regarding the privacy of this website, please direct inquiries to the contact method provided in this website.
      </p>
    </section>
  </div>
</template>
