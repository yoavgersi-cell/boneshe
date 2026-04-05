import {
  Body,
  Button,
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

interface ConfirmationEmailProps {
  guestName: string
  eventTitle: string
  eventDate?: string | null
  eventTime?: string | null
  eventLocation?: string | null
  eventMessage?: string | null
  guestCount: number
  itemsSummary?: string | null
  cancelUrl: string
}

export function ConfirmationEmail({
  guestName,
  eventTitle,
  eventDate,
  eventTime,
  eventLocation,
  eventMessage,
  guestCount,
  itemsSummary,
  cancelUrl,
}: ConfirmationEmailProps) {
  return (
    <Html dir="rtl" lang="he">
      <Head>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Heebo:wght@400;500;700&display=swap');
          * { font-family: 'Heebo', Arial, sans-serif; }
        `}</style>
      </Head>
      <Preview>אישרת הגעה ל{eventTitle} ✓</Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Section style={headerStyle}>
            <Heading style={headingStyle}>✓ אישרת הגעה!</Heading>
          </Section>

          <Section style={contentStyle}>
            <Text style={greetingStyle}>שלום {guestName},</Text>
            <Text style={textStyle}>
              אישרת הגעה ל<strong>{eventTitle}</strong>
              {guestCount > 1 && ` עם עוד ${guestCount - 1} אנשים`}.
            </Text>

            {(eventDate || eventTime || eventLocation) && (
              <Section style={detailsBoxStyle}>
                {eventDate && (
                  <Text style={detailStyle}>
                    📅 {formatHebrewDate(eventDate)}
                  </Text>
                )}
                {eventTime && (
                  <Text style={detailStyle}>
                    🕐 {formatHebrewTime(eventTime)}
                  </Text>
                )}
                {eventLocation && (
                  <Text style={detailStyle}>
                    📍 {eventLocation}
                  </Text>
                )}
              </Section>
            )}

            {eventMessage && (
              <Text style={messageStyle}>{eventMessage}</Text>
            )}

            {itemsSummary && (
              <Section style={itemsBoxStyle}>
                <Text style={itemsLabelStyle}>אתה מביא:</Text>
                <Text style={itemsValueStyle}>{itemsSummary}</Text>
              </Section>
            )}

            <Hr style={hrStyle} />

            <Text style={smallTextStyle}>
              אם שינית את דעתך, תוכל לבטל את השתתפותך:
            </Text>
            <Button href={cancelUrl} style={cancelButtonStyle}>
              ביטול השתתפות
            </Button>
          </Section>

          <Section style={footerStyle}>
            <Text style={footerTextStyle}>
              בוא.נשב — תיאום מפגשים בקלות
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

export default ConfirmationEmail

const bodyStyle = {
  backgroundColor: '#f5f5f5',
  margin: '0',
  padding: '0',
  direction: 'rtl' as const,
}

const containerStyle = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  maxWidth: '560px',
  borderRadius: '8px',
  overflow: 'hidden',
}

const headerStyle = {
  backgroundColor: '#4f46e5',
  padding: '32px 24px',
  textAlign: 'center' as const,
}

const headingStyle = {
  color: '#ffffff',
  fontSize: '24px',
  fontWeight: '700',
  margin: '0',
}

const contentStyle = {
  padding: '32px 24px',
}

const greetingStyle = {
  fontSize: '18px',
  fontWeight: '700',
  color: '#111827',
  margin: '0 0 8px',
}

const textStyle = {
  fontSize: '16px',
  color: '#374151',
  margin: '0 0 24px',
  lineHeight: '1.6',
}

const detailsBoxStyle = {
  backgroundColor: '#f9fafb',
  borderRadius: '8px',
  padding: '16px',
  margin: '0 0 24px',
}

const detailStyle = {
  fontSize: '15px',
  color: '#374151',
  margin: '0 0 8px',
}

const messageStyle = {
  fontSize: '15px',
  color: '#6b7280',
  fontStyle: 'italic',
  margin: '0 0 24px',
  lineHeight: '1.6',
}

const itemsBoxStyle = {
  backgroundColor: '#eff6ff',
  borderRadius: '8px',
  padding: '16px',
  margin: '0 0 24px',
  borderRight: '4px solid #3b82f6',
}

const itemsLabelStyle = {
  fontSize: '13px',
  fontWeight: '700',
  color: '#3b82f6',
  textTransform: 'uppercase' as const,
  margin: '0 0 4px',
  letterSpacing: '0.05em',
}

const itemsValueStyle = {
  fontSize: '15px',
  color: '#1e40af',
  margin: '0',
  fontWeight: '500',
}

const hrStyle = {
  borderColor: '#e5e7eb',
  margin: '24px 0',
}

const smallTextStyle = {
  fontSize: '14px',
  color: '#6b7280',
  margin: '0 0 12px',
}

const cancelButtonStyle = {
  backgroundColor: '#f3f4f6',
  color: '#374151',
  fontSize: '14px',
  padding: '10px 20px',
  borderRadius: '6px',
  textDecoration: 'none',
  display: 'inline-block',
}

const footerStyle = {
  backgroundColor: '#f9fafb',
  padding: '16px 24px',
  textAlign: 'center' as const,
}

const footerTextStyle = {
  fontSize: '12px',
  color: '#9ca3af',
  margin: '0',
}
