<template>
  <div class="main advertise-page">
    <h1 class="advertise-page__title">
      Advertisement Pricing
    </h1>

    <div class="advertise-page__intro">
      <p>
        Edupatra is a leading website for education related news and content in Nepal. Edupatra is run by an experienced team of Edusanjal with more than 10 years of experience in delivering education related content through digital platforms.
      </p>
      <p>
        Edupatra provides promotional services to organizations with banner image advertisement.
      </p>
    </div>

    <div class="advertise-page__table-wrap">
      <table class="advertise-page__table">
        <thead>
          <tr>
            <th
              rowspan="2"
              class="advertise-page__position-header"
            >
              Banner Position
            </th>
            <th
              colspan="2"
              class="advertise-page__price-header"
            >
              Price (NRs.) per month
            </th>
          </tr>
          <tr>
            <th>Full (1300x90px)</th>
            <th>Half (650x90px)</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="row in pricingRows"
            :key="row.position"
          >
            <td class="advertise-page__position-cell">
              {{ row.position }}
            </td>
            <td>{{ row.fullPrice }}</td>
            <td>{{ row.halfPrice }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="advertise-page__info-box">
      <p>Additional discounts are available on bulk subscription.</p>
      <p>On an annual contract, 10% discount on quarterly installment paid in advance.</p>
      <p>On a quarterly contract, 5% discount on payment in advance.</p>
      <p>All prices are in Nepali Rupees and are exclusive of VAT.</p>
    </div>

    <div class="advertise-page__contact-box">
      <p>
        For more information, please feel free to contact us.
      </p>
      <a
        href="tel:+97714155052"
        class="advertise-page__contact-link"
      >
        +977-1-4155052
      </a>
      <a
        href="mailto:marketing@edusanjal.com"
        class="advertise-page__contact-link"
      >
        marketing@edusanjal.com
      </a>
    </div>
  </div>
</template>

<script setup lang="ts">
const pricingRows = [
  { position: 'Top (T1)', fullPrice: '60,000', halfPrice: '35,000' },
  { position: 'Mid (M2)', fullPrice: '45,000', halfPrice: '25,000' },
  { position: 'Mid (M3)', fullPrice: '40,000', halfPrice: '22,500' },
  { position: 'Bottom (B4)', fullPrice: '30,000', halfPrice: '17,500' },
  { position: 'Bottom (B5)', fullPrice: '25,000', halfPrice: '15,000' },
]

applyPageSeo({
  title: 'Advertisement Pricing',
  description: 'Advertise with Edupatra. Banner advertisement pricing for education news and content in Nepal.',
  jsonLdType: 'WebPage',
})
</script>

<style scoped>
.advertise-page__title {
  margin-bottom: 1.5rem;
  font-size: 1.75rem;
  font-weight: 600;
  line-height: 1.2;
  color: #3a3a3a;
}

.advertise-page__intro {
  margin-bottom: 2rem;
  max-width: 52rem;
  font-size: 0.9375rem;
  line-height: 1.7;
  color: #555;
}

.advertise-page__intro p + p {
  margin-top: 1rem;
}

.advertise-page__table-wrap {
  margin-bottom: 2rem;
  overflow-x: auto;
}

.advertise-page__table {
  width: 100%;
  max-width: 42rem;
  border-collapse: collapse;
  font-size: 0.9375rem;
  color: #444;
}

.advertise-page__table th,
.advertise-page__table td {
  border: 1px solid #d9d9d9;
  padding: 0.75rem 1rem;
  text-align: center;
}

.advertise-page__table th {
  font-weight: 600;
  background: #fafafa;
  color: #333;
}

.advertise-page__position-header,
.advertise-page__position-cell {
  text-align: left;
}

.advertise-page__info-box,
.advertise-page__contact-box {
  max-width: 52rem;
  margin-bottom: 1.5rem;
  padding: 1.25rem 1.5rem;
  background: #f5f5f5;
  font-size: 0.9375rem;
  line-height: 1.7;
  color: #555;
}

.advertise-page__info-box p + p,
.advertise-page__contact-box p + p {
  margin-top: 0.35rem;
}

.advertise-page__contact-link {
  display: block;
  margin-top: 0.5rem;
  color: #2563eb;
  text-decoration: none;
}

.advertise-page__contact-link:hover {
  text-decoration: underline;
}

:global(.dark) .advertise-page__title {
  color: #f5f5f5;
}

:global(.dark) .advertise-page__intro,
:global(.dark) .advertise-page__info-box,
:global(.dark) .advertise-page__contact-box {
  color: #d4d4d4;
}

:global(.dark) .advertise-page__table th,
:global(.dark) .advertise-page__table td {
  border-color: #404040;
  color: #e5e5e5;
}

:global(.dark) .advertise-page__table th {
  background: #262626;
  color: #f5f5f5;
}

:global(.dark) .advertise-page__info-box,
:global(.dark) .advertise-page__contact-box {
  background: #262626;
}

:global(.dark) .advertise-page__contact-link {
  color: #60a5fa;
}
</style>
