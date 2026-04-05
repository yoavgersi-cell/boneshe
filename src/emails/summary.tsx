import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from '@react-email/components'
import * as React from 'react'
import { formatHebrewDate, formatHebrewTime } from '../lib/utils'

interface SummaryEmailProps {
  guestName: string
  eventTitle: string
  eventDate?: string | null
  eventTime?: string | null
  eventLocation?: string | null
  totalPeople: number
  itemsSummary?: string | null
  fullItemsList?: string | null
  cancelUrl: string
}

export function SummaryEmail({
  guestName,
  eventTitle,
  eventDate,
  eventTime,
  eventLocation,
  totalPeople,
  itemsSummary,
  fullItemsList,
  cancelUrl,
}: SummaryEmailProps) {
  return (
    <Html dir="rtl" lang="he">
      <Head>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700&display=swap');
          * { font-family: 'Heebo', Arial, sans-serif; }
        `}</style>
      </Head>
      <Preview>האירוע {eventTitle} מאושר — להתראות ב{eventDate ? formatHebrewDate(eventDate) : 'קרוב'}</Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Section style={headerStyle}>
            <Heading style={headingStyle}>האירוע מאושר! 🎉</Heading>
            <Text style={subheadingStyle}>{eventTitle}</Text>
          </Section>

          <Section style={contentStyle}>
            <Text style={greetingStyle}>שלום {guestName},</Text>
            <Text style={textStyle}>
              האירוע <strong>{eventTitle}</strong> מאושר ומתקיים!
              יגיעו סך הכל <strong>{totalPeople} אנשים</strong>.
            </Text>

            {(eventDate || eventTime || eventLocation) && (
              <Section style={detailsBoxStyle}>
                {eventDate && (
                  <Text style={detailStyle}>📅 {formatHebrewDate(eventDate)}</Text>
                )}
                {eventTime && (
                  <Text style={detailStyle}>🕐 {formatHebrewTime(eventTime)}</Text>
                )}
                {eventLocation && (
                  <Text style={detailStyle}>📍 {eventLocation}</Text>
                )}
              </Section>
            )}

            {itemsSummary && (
              <Section style={itemsBoxStyle}>
                <Text style={itemsLabelStyle}>אתה מביא:</Text>
                <Text style={itemsValueStyle}>{itemsSummary}</Text>
              </Section>
            )}

            {fullItemsList && (
              <Section style={fullListStyle}>
                <Text style={fullListLabelStyle}>רשימת הבאות מלאה:</Text>
                <Text style={fullListTextStyle}>{fullItemsList}</Text>
              </Section>
            )}

            <Hr style={hrStyle} />

            <Text style={smallTextStyle}>
              <a href={cancelUrl} style={cancelLinkStyle}>לביטול השתתפות לחץ כאן</a>
            </Text>
          </Section>

          <Section style={footerStyle}>
            <Text style={footerTextStyle}>בוא.נשב — תיאום מפגשים בקלות</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

export default SummaryEmail

const bodyStyle = { backgroundColor: '#f5f5f5', margin: '0', padding: '0', direction: 'rtl' as const }
const containerStyle = { backgroundColor: '#ffffff', margin: '0 auto', maxWidth: '560px', borderRadius: '8px', overflow: 'hidden' }
const headerStyle = { backgroundColor: '#059669', padding: '32px 24px', textAlign: 'center' as const }
const headingStyle = { color: '#ffffff', fontSize: '24px', fontWeight: '700', margin: '0 0 8px' }
const subheadingStyle = { color: '#d1fae5', fontSize: '18px', margin: '0' }
const contentStyle = { padding: '32px 24px' }
const greetingStyle = { fontSize: '18px', fontWeight: '700', color: '#111827', margin: '0 0 8px' }
const textStyle = { fontSize: '16px', color: '#374151', margin: '0 0 24px', lineHeight: '1.6' }
const detailsBoxStyle = { backgroundColor: '#f9fafb', borderRadius: '8px', padding: '16px', margin: '0 0 24px' }
const detailStyle = { fontSize: '15px', color: '#374151', margin: '0 0 8px' }
const itemsBoxStyle = { backgroundColor: '#eff6ff', borderRadius: '8px', padding: '16px', margin: '0 0 16px', borderRight: '4px solid #3b82f6' }
const itemsLabelStyle = { fontSize: '13px', fontWeight: '700', color: '#3b82f6', margin: '0 0 4px' }
const itemsValueStyle = { fontSize: '15px', color: '#1e40af', margin: '0', fontWeight: '500' }
const fullListStyle = { backgroundColor: '#f9fafb', borderRadius: '8px', padding: '16px', margin: '0 0 24px' }
const fullListLabelStyle = { fontSize: '13px', fontWeight: '700', color: '#6b7280', margin: '0 0 8px' }
const fullListTextStyle = { fontSize: '14px', color: '#374151', margin: '0', lineHeight: '1.8', whiteSpace: 'pre-line' as const }
const hrStyle = { borderColor: '#e5e7eb', margin: '24px 0' }
const smallTextStyle = { fontSize: '14px', color: '#6b7280', margin: '0' }
const cancelLinkStyle = { color: '#6b7280' }
const footerStyle = { backgroundColor: '#f9fafb', padding: '16px 24px', textAlign: 'center' as const }
const footerTextStyle = { fontSize: '12px', color: '#9ca3af', margin: '0' }
